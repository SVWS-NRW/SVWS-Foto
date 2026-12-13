// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';
import { checkBuildTools, createWebappZip, releaseFiles } from './release-build.mjs';
import { createGithubRelease } from './release-github.mjs';
import { bumpVersion, parseArgs, release } from './release.mjs';
import { ReleaseError } from './release-shell.mjs';

/** Shell-Dublett: zeichnet Befehle auf; `fail` (Teilstrings) lässt passende Befehle scheitern. */
function fakeShell({ fail = [], outputs = {} } = {}) {
  const calls = [];
  const check = (cmd) => {
    calls.push(cmd);
    if (fail.some((part) => cmd.includes(part))) throw new Error(`fehlgeschlagen: ${cmd}`);
  };
  return {
    calls,
    run: check,
    output(cmd) {
      check(cmd);
      return outputs[cmd] ?? (cmd.startsWith('git config') ? 'origin' : '');
    },
  };
}

const noLog = () => {};

describe('parseArgs / bumpVersion', () => {
  it('nimmt patch als Standard und erkennt Flags mit und ohne Strich', () => {
    expect(parseArgs([])).toEqual({ bump: 'patch', dryRun: false });
    expect(parseArgs(['--minor'])).toEqual({ bump: 'minor', dryRun: false });
    expect(parseArgs(['major', '--dry-run'])).toEqual({ bump: 'major', dryRun: true });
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
  const base = { bump: 'patch', platform: 'linux', log: noLog };

  it('läuft in der Reihenfolge Prüfung, Version, Build, Push, Entwurf', () => {
    const sh = fakeShell();
    release({ ...base, sh });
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

  it('bricht bei fehlender Voraussetzung ab, bevor etwas verändert wird', () => {
    for (const fail of ['gh auth status', 'git ls-remote', 'wine --version']) {
      const sh = fakeShell({ fail: [fail] });
      expect(() => release({ ...base, sh })).toThrow(ReleaseError);
      expect(sh.calls.some((c) => c.startsWith('npm version'))).toBe(false);
    }
    const dirty = fakeShell({ outputs: { 'git status --porcelain': ' M x' } });
    expect(() => release({ ...base, sh: dirty })).toThrow(/nicht committete/);
  });

  it('nimmt bei Build-Fehler Tag und Commit zurück und pusht nicht', () => {
    const sh = fakeShell({ fail: ['release:build'] });
    expect(() => release({ ...base, sh })).toThrow(/steht wieder auf/);
    expect(sh.calls.filter((c) => c.startsWith('git tag -d v'))).toHaveLength(1);
    expect(sh.calls).toContain('git reset --keep HEAD~1');
    expect(sh.calls.some((c) => c.includes('push'))).toBe(false);
  });

  it('lässt bei Push-Fehler Commit und Tag stehen', () => {
    const sh = fakeShell({ fail: ['git push'] });
    expect(() => release({ ...base, sh })).toThrow(/Push fehlgeschlagen/);
    expect(sh.calls.some((c) => c.startsWith('git tag -d'))).toBe(false);
    expect(sh.calls.some((c) => c.includes('release:github'))).toBe(false);
  });

  it('führt im Trockenlauf nichts aus', () => {
    const sh = fakeShell();
    const lines = [];
    release({ ...base, dryRun: true, sh, log: (l) => lines.push(l) });
    expect(sh.calls).toEqual([]);
    expect(lines.some((l) => l.includes('[dry-run] git push --follow-tags'))).toBe(true);
    expect(lines.some((l) => l.includes('[dry-run] npm version patch'))).toBe(true);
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
