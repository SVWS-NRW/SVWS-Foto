#!/usr/bin/env node
// Release-Ablauf: Version erhöhen → bauen → Commit und Tag pushen → GitHub-Release-Entwurf anlegen.
//
// Aufruf:
//   npm run release            # patch: 0.1.0 → 0.1.1
//   npm run release minor      # minor: 0.1.0 → 0.2.0
//   npm run release major      # major: 0.1.0 → 1.0.0
//   npm run release -- --dry-run   # zeigt die Schritte, führt nichts aus (-- reicht das Flag durch)
//
// Schlägt der Build fehl, wird die Versionserhöhung (Commit + Tag) lokal zurückgenommen.
// Gepusht wird erst nach erfolgreichem Build.
import { checkBuildTools, readPackageVersion } from './release-build.mjs';
import { ReleaseError, dryShell, isMain, realShell, succeeds } from './release-shell.mjs';

const BUMP_TYPES = ['patch', 'minor', 'major'];

/** Liest `patch|minor|major` und `--dry-run` aus den Argumenten. */
export function parseArgs(argv) {
  const words = argv.map((a) => a.replace(/^-+/, ''));
  const dryRun = words.includes('dry-run');
  const bumps = words.filter((w) => w !== 'dry-run');
  if (bumps.some((w) => !BUMP_TYPES.includes(w)) || bumps.length > 1) {
    throw new ReleaseError(
      `Unbekannter Parameter: ${argv.join(' ')}\n  Erlaubt: ${BUMP_TYPES.join(' | ')} (Standard: patch) und --dry-run`
    );
  }
  return { bump: bumps[0] ?? 'patch', dryRun };
}

/** Errechnet die Version, die `npm version <bump>` erzeugen würde (für die Anzeige im Trockenlauf). */
export function bumpVersion(version, bump) {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

/** Prüft alle Voraussetzungen, bevor etwas verändert wird. Die Werkzeuge werden dazu benutzt. */
export function checkPrerequisites({ sh, platform }) {
  if (sh.output('git status --porcelain') !== '') {
    throw new ReleaseError(
      'Das Arbeitsverzeichnis enthält nicht committete Änderungen. Bitte zuerst committen.'
    );
  }
  if (!succeeds(sh, 'gh auth status')) {
    throw new ReleaseError('Die GitHub CLI ist nicht angemeldet. Bitte zuerst `gh auth login` ausführen.');
  }
  const branch = sh.output('git rev-parse --abbrev-ref HEAD');
  let remote;
  try {
    sh.output('git rev-parse --abbrev-ref --symbolic-full-name @{u}');
    remote = sh.output(`git config branch.${branch}.remote`);
  } catch {
    throw new ReleaseError(
      `Der Branch "${branch}" hat keinen Upstream auf GitHub. Bitte zuerst \`git push -u origin ${branch}\` ausführen.`
    );
  }
  if (!succeeds(sh, `git ls-remote --heads ${remote}`)) {
    throw new ReleaseError(
      `Der Upstream "${remote}" ist nicht erreichbar (\`git ls-remote ${remote}\` schlägt fehl).`
    );
  }
  checkBuildTools({ platform, sh });
  return branch;
}

/** Nimmt die lokale Versionserhöhung (Commit + Tag) zurück. Der Baum war vorher sauber. */
function rollbackVersion(sh, version) {
  sh.run(`git tag -d v${version}`);
  sh.run('git reset --keep HEAD~1');
}

/** Führt `cmd` aus; bei einem Fehler läuft `onFail` und danach wird `ReleaseError(message)` geworfen. */
function attempt(sh, cmd, message, onFail = () => {}) {
  try {
    sh.run(cmd);
  } catch {
    onFail();
    throw new ReleaseError(message);
  }
}

/** Führt den Release-Ablauf aus. `sh` ist die Shell (echt, Trockenlauf oder Dublett im Test). */
export function release({ bump, dryRun = false, sh, platform = process.platform, log = console.log }) {
  const shell = dryRun ? dryShell(log) : sh;
  const oldVersion = readPackageVersion();
  const branch = checkPrerequisites({ sh: shell, platform });

  shell.run(`npm version ${bump} -m "%s"`);
  const version = dryRun ? bumpVersion(oldVersion, bump) : readPackageVersion();
  log(`\n▶ Version ${oldVersion} → ${version} (Branch ${branch || 'aktuell'})\n`);

  attempt(
    shell,
    'npm run release:build',
    `Version steht wieder auf ${oldVersion}. Fehler beheben und \`npm run release ${bump}\` erneut ausführen.`,
    () => {
      log(`\n✖ Build fehlgeschlagen – Versionserhöhung auf ${version} wird zurückgenommen.`);
      rollbackVersion(shell, version);
    }
  );
  attempt(
    shell,
    'git push --follow-tags',
    `Push fehlgeschlagen. Commit und Tag v${version} sind lokal vorhanden.\n  Nach Behebung: \`git push --follow-tags && npm run release:github\``
  );
  attempt(
    shell,
    'npm run release:github',
    'Anlegen des Release-Entwurfs fehlgeschlagen. Die Dateien liegen in release/.\n  Erneut versuchen mit: `npm run release:github`'
  );
  log(
    dryRun
      ? '\n✔ Trockenlauf beendet, es wurde nichts ausgeführt.'
      : `\n✔ Release-Entwurf v${version} ist auf GitHub angelegt. Dort Release-Notes eintragen und veröffentlichen.`
  );
}

if (isMain(import.meta.url)) {
  try {
    release({ ...parseArgs(process.argv.slice(2)), sh: realShell });
  } catch (error) {
    console.error(`\n✖ ${error instanceof ReleaseError ? error.message : error}`);
    process.exit(1);
  }
}
