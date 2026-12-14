#!/usr/bin/env node
// Baut die drei Release-Dateien nach release/ (ohne Versionserhöhung und Upload):
//
//   SVWS-Foto-Setup-<v>.exe      Windows-Installer (NSIS)
//   SVWS-Foto-<v>.AppImage       Linux
//   svws-foto-<v>-webserver.zip  dist/ plus impressum.example.js
//
// Aufruf: npm run release:build
//
// Plattformen: Unter Windows wird NSIS nativ gebaut und das AppImage in WSL
// (scripts/build-appimage-wsl.sh). Unter Linux baut electron-builder beides, den Windows-Installer
// über `wine`. Das ZIP entsteht mit fflate, also ohne `zip`/`rm` und auf jeder Plattform gleich.
//
// Nur für Entwickler: `--skip-linux` lässt das AppImage aus (z. B. wenn WSL noch nicht eingerichtet
// ist). Das Release-Skript übergibt es nie.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';
import { ReleaseError, isMain, realShell, succeeds } from './release-shell.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

/** Namen der drei Release-Dateien zu einer Version. */
export function releaseFiles(version) {
  return [`SVWS-Foto-Setup-${version}.exe`, `SVWS-Foto-${version}.AppImage`, webserverZip(version)];
}

/** Name des Web-App-ZIPs; Schreibweise wie bei den anderen SVWS-Werkzeugen. */
function webserverZip(version) {
  return `svws-foto-${version}-webserver.zip`;
}

/** Befehl in WSL über eine Login-Shell, damit ein in `~/.profile` eingetragenes Node gefunden wird. */
function inWsl(command) {
  return `wsl -e bash -lc "${command}"`;
}

/** Liest die Version aus der package.json des Projekts. */
export function readPackageVersion(root = ROOT) {
  return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
}

/**
 * Prüft, ob die Werkzeuge für den Build laufen — sie werden dazu wirklich benutzt, nicht nur gesucht.
 * Wirft `ReleaseError`, bevor irgendetwas verändert wurde.
 */
export function checkBuildTools({ platform, sh, skipLinux = false }) {
  if (platform === 'win32') {
    if (skipLinux) return;
    if (!succeeds(sh, 'wsl -e true')) {
      throw new ReleaseError(
        'WSL ist nicht einsatzbereit (`wsl -e true` schlägt fehl). Das AppImage wird unter Windows in WSL gebaut: ' +
          'WSL mit einer Linux-Distribution einrichten (`wsl --install`).'
      );
    }
    if (!succeeds(sh, inWsl('node --version')) || !succeeds(sh, inWsl('npm --version'))) {
      throw new ReleaseError(
        'In WSL fehlt Node.js mit npm (`wsl -e bash -lc "node --version"` schlägt fehl). In der WSL-Distribution ' +
          'Node.js 22 installieren, z. B. das Linux-Archiv von nodejs.org nach ~/node und ~/node/bin in ~/.profile.'
      );
    }
    return;
  }
  if (platform === 'linux') {
    if (!succeeds(sh, 'wine --version')) {
      throw new ReleaseError(
        '`wine` fehlt oder läuft nicht (`wine --version`). Es wird für den Windows-Installer gebraucht.'
      );
    }
    return;
  }
  throw new ReleaseError(
    `Plattform ${platform} wird für Release-Builds nicht unterstützt (Windows oder Linux).`
  );
}

/** Packt den Inhalt von dist/ (ohne Source-Maps) plus impressum.example.js (aus public/) in ein ZIP. */
export function createWebappZip({ root = ROOT, target }) {
  const dist = join(root, 'dist');
  const files = {};
  for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name.endsWith('.map')) continue;
    const absolute = join(entry.parentPath, entry.name);
    const name = absolute.slice(dist.length + 1).replace(/\\/g, '/');
    files[name] = new Uint8Array(readFileSync(absolute));
  }
  files['impressum.example.js'] = new Uint8Array(readFileSync(join(root, 'public', 'impressum.example.js')));
  writeFileSync(target, zipSync(files));
}

/** Baut die Release-Dateien. Windows und Linux unterscheiden sich nur im Weg zum AppImage. */
export function buildRelease({ platform, sh, root = ROOT, skipLinux = false, log = console.log }) {
  checkBuildTools({ platform, sh, skipLinux });
  const version = readPackageVersion(root);
  const releaseDir = join(root, 'release');

  log(`▶ Release-Build ${version}`);
  rmSync(releaseDir, { recursive: true, force: true });
  sh.run('npm run build');

  if (platform === 'win32') {
    sh.run('npx electron-builder --win nsis --publish never');
    if (!skipLinux) sh.run(`wsl --cd "${root}" -e bash -l scripts/build-appimage-wsl.sh`);
  } else {
    const targets = skipLinux ? '--win nsis' : '--linux AppImage --win nsis';
    sh.run(`npx electron-builder ${targets} --publish never`);
  }

  mkdirSync(releaseDir, { recursive: true });
  createWebappZip({ root, target: join(releaseDir, webserverZip(version)) });

  const expected = releaseFiles(version).filter((name) => !(skipLinux && name.endsWith('.AppImage')));
  const missing = expected.filter((name) => !existsSync(join(releaseDir, name)));
  if (missing.length > 0) {
    throw new ReleaseError(`Im Ordner release/ fehlen: ${missing.join(', ')}`);
  }
  log(`✔ Fertig: ${expected.join(', ')}`);
}

if (isMain(import.meta.url)) {
  try {
    buildRelease({
      platform: process.platform,
      sh: realShell,
      skipLinux: process.argv.includes('--skip-linux'),
    });
  } catch (error) {
    console.error(`\n✖ ${error instanceof ReleaseError ? error.message : error}`);
    process.exit(1);
  }
}
