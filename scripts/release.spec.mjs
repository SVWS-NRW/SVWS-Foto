// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';
import { checkBuildTools, createWebappZip, releaseFiles } from './release-build.mjs';
import { createGithubRelease } from './release-github.mjs';
import { bumpVersion, parseArgs, release } from './release.mjs';
import { prepareSigning, signFile } from './release-sign.mjs';
import { ReleaseError } from './release-shell.mjs';

/** Shell-Dublett: zeichnet Befehle auf; `fail` (Teilstrings) lässt passende Befehle scheitern. */
function fakeShell({ fail = [], outputs = {} } = {}) {
  const calls = [];
  const envs = [];
  const check = (cmd) => {
    calls.push(cmd);
    if (fail.some((part) => cmd.includes(part))) throw new Error(`fehlgeschlagen: ${cmd}`);
  };
  return {
    calls,
    envs,
    run(cmd, opts) {
      check(cmd);
      if (opts?.env) envs.push(opts.env);
    },
    output(cmd) {
      check(cmd);
      return outputs[cmd] ?? (cmd.startsWith('git config') ? 'origin' : '');
    },
  };
}

const noLog = () => {};

describe('parseArgs / bumpVersion', () => {
  it('nimmt patch als Standard und erkennt Flags mit und ohne Strich', () => {
    expect(parseArgs([])).toEqual({ bump: 'patch', dryRun: false, noSign: false });
    expect(parseArgs(['--no-sign']).noSign).toBe(true);
    expect(parseArgs(['--minor'])).toEqual({ bump: 'minor', dryRun: false, noSign: false });
    expect(parseArgs(['major', '--dry-run'])).toEqual({ bump: 'major', dryRun: true, noSign: false });
  });
  it('lehnt Unbekanntes und mehrere Stufen ab', () => {
    expect(() => parseArgs(['huge'])).toThrow(ReleaseError);
    expect(() => parseArgs(['patch', 'minor'])).toThrow(ReleaseError);
  });
  it('erhöht Versionen', () => {
    expect(bumpVersion('0.3.3', 'patch')).toBe('0.3.4');
    expect(bumpVersion('0.3.3', 'minor')).toBe('0.4.0');
    expect(bumpVersion('0.3.3', 'major')).toBe('1.0.0');
  });
});

describe('checkBuildTools', () => {
  it('benutzt unter Windows WSL samt Node', () => {
    const sh = fakeShell();
    checkBuildTools({ platform: 'win32', sh });
    expect(sh.calls).toEqual([
      'wsl -e true',
      'wsl -e bash -lc "node --version"',
      'wsl -e bash -lc "npm --version"',
    ]);
  });
  it('meldet fehlendes WSL bzw. fehlendes Node in WSL getrennt', () => {
    const noWsl = fakeShell({ fail: ['wsl -e true'] });
    expect(() => checkBuildTools({ platform: 'win32', sh: noWsl })).toThrow(/WSL ist nicht einsatzbereit/);
    const noNode = fakeShell({ fail: ['node --version'] });
    expect(() => checkBuildTools({ platform: 'win32', sh: noNode })).toThrow(/Node\.js/);
  });
  it('benutzt unter Linux wine und kennt keine anderen Plattformen', () => {
    const sh = fakeShell();
    checkBuildTools({ platform: 'linux', sh });
    expect(sh.calls).toEqual(['wine --version']);
    expect(() => checkBuildTools({ platform: 'linux', sh: fakeShell({ fail: ['wine'] }) })).toThrow(/wine/);
    expect(() => checkBuildTools({ platform: 'darwin', sh })).toThrow(/nicht unterstützt/);
  });
});

describe('release', () => {
  const base = { bump: 'patch', platform: 'linux', log: noLog, warn: noLog, noSign: true };

  it('läuft in der Reihenfolge Prüfung, Version, Build, Push, Entwurf', async () => {
    const sh = fakeShell();
    await release({ ...base, sh });
    const order = [
      'git status',
      'gh auth status',
      'git ls-remote --heads origin',
      'wine --version',
      'npm version patch',
      'npm run release:build',
      'git push --follow-tags',
      'npm run release:github',
    ];
    const positions = order.map((part) => sh.calls.findIndex((c) => c.includes(part)));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('bricht bei fehlender Voraussetzung ab, bevor etwas verändert wird', async () => {
    for (const fail of ['gh auth status', 'git ls-remote', 'wine --version']) {
      const sh = fakeShell({ fail: [fail] });
      await expect(release({ ...base, sh })).rejects.toThrow(ReleaseError);
      expect(sh.calls.some((c) => c.startsWith('npm version'))).toBe(false);
    }
    const dirty = fakeShell({ outputs: { 'git status --porcelain': ' M x' } });
    await expect(release({ ...base, sh: dirty })).rejects.toThrow(/nicht committete/);
  });

  it('nimmt bei Build-Fehler Tag und Commit zurück und pusht nicht', async () => {
    const sh = fakeShell({ fail: ['release:build'] });
    await expect(release({ ...base, sh })).rejects.toThrow(/steht wieder auf/);
    expect(sh.calls.filter((c) => c.startsWith('git tag -d v'))).toHaveLength(1);
    expect(sh.calls).toContain('git reset --keep HEAD~1');
    expect(sh.calls.some((c) => c.includes('push'))).toBe(false);
  });

  it('lässt bei Push-Fehler Commit und Tag stehen', async () => {
    const sh = fakeShell({ fail: ['git push'] });
    await expect(release({ ...base, sh })).rejects.toThrow(/Push fehlgeschlagen/);
    expect(sh.calls.some((c) => c.startsWith('git tag -d'))).toBe(false);
    expect(sh.calls.some((c) => c.includes('release:github'))).toBe(false);
  });

  it('führt im Trockenlauf nichts aus', async () => {
    const sh = fakeShell();
    const lines = [];
    await release({ ...base, dryRun: true, sh, log: (l) => lines.push(l) });
    expect(sh.calls).toEqual([]);
    expect(lines.some((l) => l.includes('[dry-run] git push --follow-tags'))).toBe(true);
    expect(lines.some((l) => l.includes('[dry-run] npm version patch'))).toBe(true);
  });
});

const TOKEN_OUTPUT = {
  'pkcs11-tool --module "/usr/lib/libeToken.so" --list-slots': 'Slot 0\n  token label : SVWS',
};

describe('prepareSigning', () => {
  const args = { platform: 'linux', env: {}, log: noLog, warn: noLog };

  it('signiert mit Token, fragt die PIN einmal ab und gibt sie nicht in Befehlen aus', async () => {
    const sh = fakeShell({ outputs: TOKEN_OUTPUT });
    const asked = [];
    const signing = await prepareSigning({ ...args, sh, askPin: async (q) => (asked.push(q), 'geheim') });
    expect(signing).toEqual({ cmd: 'winsign', pin: 'geheim' });
    expect(asked).toHaveLength(1);
    expect(sh.calls.join(' ')).not.toContain('geheim');
  });
  it('nimmt die PIN aus TOKEN_PIN, ohne zu fragen', async () => {
    const sh = fakeShell({ outputs: TOKEN_OUTPUT });
    const askPin = async () => {
      throw new Error('darf nicht fragen');
    };
    expect(await prepareSigning({ ...args, sh, askPin, env: { TOKEN_PIN: '1234' } })).toEqual({
      cmd: 'winsign',
      pin: '1234',
    });
  });
  it('signiert nicht: --no-sign, fremde Plattform, kein winsign, kein Token, keine PIN, keine Konsole', async () => {
    const askPin = async () => 'x';
    const tokenSh = () => fakeShell({ outputs: TOKEN_OUTPUT });
    expect(await prepareSigning({ ...args, sh: tokenSh(), askPin, noSign: true })).toBeNull();
    expect(await prepareSigning({ ...args, sh: tokenSh(), askPin, platform: 'win32' })).toBeNull();
    expect(
      await prepareSigning({
        ...args,
        sh: fakeShell({ fail: ['command -v'], outputs: TOKEN_OUTPUT }),
        askPin,
      })
    ).toBeNull();
    expect(await prepareSigning({ ...args, sh: fakeShell(), askPin })).toBeNull();
    expect(await prepareSigning({ ...args, sh: tokenSh(), askPin: async () => '' })).toBeNull();
    expect(await prepareSigning({ ...args, sh: tokenSh() })).toBeNull();
  });
});

describe('signFile', () => {
  it('übergibt die PIN nur über die Umgebung', () => {
    const sh = fakeShell();
    signFile({ sh, signing: { cmd: 'winsign', pin: 'geheim' }, file: 'release/a.exe' });
    expect(sh.calls).toEqual(['"winsign" --token safenet "release/a.exe" "release/a.exe"']);
    expect(sh.envs).toEqual([{ TOKEN_PIN: 'geheim' }]);
  });
});

describe('release mit Signierung', () => {
  const signed = { bump: 'patch', platform: 'linux', log: noLog, warn: noLog, askPin: async () => 'geheim' };
  const outputs = TOKEN_OUTPUT;

  it('signiert den Installer nach dem Build und vor dem Push', async () => {
    const sh = fakeShell({ outputs });
    await release({ ...signed, sh });
    const at = (part) => sh.calls.findIndex((c) => c.includes(part));
    expect(at('release:build')).toBeLessThan(at('--token safenet'));
    expect(at('--token safenet')).toBeLessThan(at('git push'));
    expect(sh.calls[at('--token safenet')]).toMatch(/SVWS-Foto-Setup-\d+\.\d+\.\d+\.exe/);
  });
  it('nimmt bei Signierfehler Tag und Commit zurück und pusht nicht', async () => {
    const sh = fakeShell({ outputs, fail: ['--token safenet'] });
    await expect(release({ ...signed, sh })).rejects.toThrow(/steht wieder auf/);
    expect(sh.calls.filter((c) => c.startsWith('git tag -d v'))).toHaveLength(1);
    expect(sh.calls.some((c) => c.includes('push'))).toBe(false);
  });
  it('veröffentlicht ohne Token unsigniert, mit Warnung', async () => {
    const sh = fakeShell();
    const warnings = [];
    await release({ ...signed, sh, warn: (w) => warnings.push(w) });
    expect(sh.calls.some((c) => c.includes('--token safenet'))).toBe(false);
    expect(sh.calls.some((c) => c.includes('release:github'))).toBe(true);
    expect(warnings.some((w) => w.includes('NICHT signiert'))).toBe(true);
  });
  it('zeigt im Trockenlauf den Signierschritt, ohne PIN zu fragen', async () => {
    const lines = [];
    const askPin = async () => {
      throw new Error('darf nicht fragen');
    };
    await release({ ...signed, askPin, dryRun: true, sh: fakeShell(), log: (l) => lines.push(l) });
    expect(lines.some((l) => l.includes('[dry-run] "winsign" --token safenet'))).toBe(true);
  });
});

describe('createGithubRelease', () => {
  it('legt einen Entwurf mit den drei Dateien an', () => {
    const sh = fakeShell();
    createGithubRelease({ sh, version: '1.2.3' });
    const [cmd] = sh.calls;
    expect(cmd).toContain('gh release create v1.2.3 --draft --title "Release 1.2.3" --notes ""');
    for (const name of releaseFiles('1.2.3')) expect(cmd).toContain(name);
  });
});

describe('createWebappZip', () => {
  let dir;
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('enthält dist/-Inhalt mit Unterordnern und impressum.example.js, aber keine Source-Maps', () => {
    dir = mkdtempSync(join(tmpdir(), 'svws-foto-zip-'));
    mkdirSync(join(dir, 'dist', 'assets'), { recursive: true });
    mkdirSync(join(dir, 'public'));
    writeFileSync(join(dir, 'dist', 'index.html'), '<html></html>');
    writeFileSync(join(dir, 'dist', 'assets', 'app.js'), 'x');
    writeFileSync(join(dir, 'dist', 'assets', 'app.js.map'), '{}');
    writeFileSync(join(dir, 'public', 'impressum.example.js'), 'window.IMPRESSUM = 1;');
    const target = join(dir, 'out.zip');
    createWebappZip({ root: dir, target });
    const files = unzipSync(new Uint8Array(readFileSync(target)));
    expect(Object.keys(files).sort()).toEqual(['assets/app.js', 'impressum.example.js', 'index.html']);
  });
});
