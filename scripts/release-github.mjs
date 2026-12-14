#!/usr/bin/env node
// Legt den GitHub-Release-Entwurf v<version> aus den Dateien in release/ an (ohne Release-Notes).
//
// Aufruf: npm run release:github
import { join } from 'node:path';
import { readPackageVersion, releaseFiles } from './release-build.mjs';
import { ReleaseError, isMain, realShell } from './release-shell.mjs';

/** Legt den Entwurf an; `gh` bricht ab, wenn es für die Version schon ein Release gibt. */
export function createGithubRelease({ sh, version = readPackageVersion() }) {
  const files = releaseFiles(version).map((name) => `"${join('release', name)}"`);
  sh.run(`gh release create v${version} --draft --title "Release ${version}" --notes "" ${files.join(' ')}`);
}

if (isMain(import.meta.url)) {
  try {
    createGithubRelease({ sh: realShell });
  } catch (error) {
    console.error(`\n✖ ${error instanceof ReleaseError ? error.message : error}`);
    process.exit(1);
  }
}
