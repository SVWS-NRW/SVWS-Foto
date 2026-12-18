// Gemeinsame Shell-Hilfen der Release-Skripte. Die Skripte erhalten ihre Shell als Parameter,
// damit der Ablauf in Tests mit einem Dublett statt mit echten Befehlen geprüft werden kann.
import { execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/** Fehler mit einer für Anwender gedachten Meldung; die Skripte geben sie ohne Stacktrace aus. */
export class ReleaseError extends Error {}

/** Echte Shell: `run` zeigt die Ausgabe an, `output` liefert sie zurück. Beide werfen bei Fehlern. */
export const realShell = {
  /** `env` ergänzt die Umgebung nur für diesen Befehl (z. B. die PIN beim Signieren). */
  run(cmd, { env } = {}) {
    execSync(cmd, { stdio: 'inherit', env: env ? { ...process.env, ...env } : process.env });
  },
  output(cmd) {
    return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  },
};

/** Trockenlauf: gibt jeden Befehl nur aus, führt nichts aus und liefert leere Ausgaben. */
export function dryShell(log) {
  return {
    run(cmd) {
      log(`[dry-run] ${cmd}`);
    },
    output(cmd) {
      log(`[dry-run] ${cmd}`);
      return '';
    },
  };
}

/** Führt `cmd` aus und liefert `true`, wenn es ohne Fehler endete (Werkzeug wird wirklich benutzt). */
export function succeeds(sh, cmd) {
  try {
    sh.output(cmd);
    return true;
  } catch {
    return false;
  }
}

/** Ob das Skript direkt gestartet wurde (`node scripts/x.mjs`) und nicht importiert wird. */
export function isMain(metaUrl) {
  return process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === metaUrl;
}
