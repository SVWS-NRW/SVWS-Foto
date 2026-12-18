// Signierung des Windows-Installers mit dem SafeNet-USB-Token (`winsign` aus svws-sign-linux).
//
// Die PIN wird einmal verdeckt abgefragt (oder aus TOKEN_PIN übernommen), nur über die Umgebung
// an den Signierprozess weitergegeben und nirgends gespeichert. Ohne Token oder `winsign` wird
// mit Warnung unsigniert veröffentlicht; `--no-sign` überspringt die Signierung ausdrücklich.
//
// Anpassbar über SIGN_CMD (Standard: winsign) und SAFENET_MODULE (Standard: /usr/lib/libeToken.so).
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { succeeds } from './release-shell.mjs';

const DEFAULT_MODULE = '/usr/lib/libeToken.so';

/** Findet den Signierbefehl: SIGN_CMD, `winsign` im PATH oder ~/.local/bin/winsign (fehlt oft im PATH). */
export function findSignCommand({ sh, env = process.env }) {
  const candidates = [env.SIGN_CMD, 'winsign', join(homedir(), '.local', 'bin', 'winsign')].filter(Boolean);
  return candidates.find((cmd) => succeeds(sh, `command -v "${cmd}"`)) ?? null;
}

/** Ob ein SafeNet-Token mit lesbarem Slot eingesteckt ist. */
function tokenPresent({ sh, env }) {
  const module = env.SAFENET_MODULE || DEFAULT_MODULE;
  try {
    return /token label/i.test(sh.output(`pkcs11-tool --module "${module}" --list-slots`));
  } catch {
    return false;
  }
}

/** Grund, warum nicht signiert werden kann (Warnung), oder `null`, wenn Befehl und Token bereit sind. */
function blocker({ sh, platform, env, cmd }) {
  if (platform !== 'linux') return 'Signierung gibt es nur unter Linux (svws-sign-linux).';
  if (!cmd) return '`winsign` nicht gefunden (svws-sign-linux).';
  if (!tokenPresent({ sh, env })) return 'SafeNet-Token nicht gefunden.';
  return null;
}

/** Liefert die PIN aus TOKEN_PIN oder der Abfrage; `null` mit Warnung, wenn keine zu bekommen ist. */
async function resolvePin({ env, askPin, log, warn }) {
  if (env.TOKEN_PIN) {
    log('▶ SafeNet-Token gefunden, PIN aus TOKEN_PIN. Der Installer wird signiert.');
    return env.TOKEN_PIN;
  }
  if (!askPin) {
    warn('⚠ Keine interaktive Konsole für die PIN-Abfrage. Der Installer wird NICHT signiert.');
    return null;
  }
  log('▶ SafeNet-Token gefunden. Der Installer wird signiert.');
  const pin = await askPin('  PIN für SafeNet eToken (leer = nicht signieren): ');
  if (!pin) warn('⚠ Keine PIN eingegeben. Der Installer wird NICHT signiert.');
  return pin || null;
}

/**
 * Klärt vor jeder Änderung, ob signiert wird, und fragt dazu einmal die PIN ab.
 * Liefert `{ cmd, pin }` oder `null`, wenn nicht signiert wird (mit Warnung).
 * `askPin(frage)` liefert die PIN als Promise; fehlt es, gibt es keine interaktive Konsole.
 */
export async function prepareSigning({
  sh,
  platform,
  noSign = false,
  env = process.env,
  askPin,
  log = console.log,
  warn = console.warn,
}) {
  if (noSign) {
    log('▶ Signierung übersprungen (--no-sign).');
    return null;
  }
  const cmd = platform === 'linux' ? findSignCommand({ sh, env }) : null;
  const reason = blocker({ sh, platform, env, cmd });
  if (reason) {
    warn(`⚠ ${reason} Der Installer wird NICHT signiert.`);
    return null;
  }
  const pin = await resolvePin({ env, askPin, log, warn });
  return pin ? { cmd, pin } : null;
}

/**
 * Signiert die Datei an Ort und Stelle. Die PIN geht nur über die Umgebung an den Kindprozess.
 * Es gibt keinen zweiten Versuch, damit ein Tippfehler den Token nicht sperrt.
 */
export function signFile({ sh, signing, file }) {
  sh.run(`"${signing.cmd}" --token safenet "${file}" "${file}"`, { env: { TOKEN_PIN: signing.pin } });
}

/** Liest die PIN verdeckt von der Konsole (stty -echo). */
export function askPinHidden(question) {
  const stty = (mode) => spawnSync('stty', [mode], { stdio: ['inherit', 'ignore', 'ignore'] });
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  stty('-echo');
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      stty('echo');
      process.stdout.write('\n');
      rl.close();
      resolve(answer);
    });
  });
}
