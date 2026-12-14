// Baut die App im Produktionsmodus in einen Wegwerf-Ordner und prüft, dass nichts vom
// Mock-SVWS darin steckt. Wird vom Spec und von `scripts/screenshots.mjs` genutzt.
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

/** Spuren des Mock: sein Ordnername und Fixture-Werte, die nur dort vorkommen. */
export const MOCK_MARKER = ['mock-svws', 'mockschule', 'Fantasie-Gesamtschule', 'Demo Benutzer'];

/** Alle Dateien unterhalb von `ordner`. */
function dateien(ordner) {
  return readdirSync(ordner).flatMap((name) => {
    const pfad = join(ordner, name);
    return statSync(pfad).isDirectory() ? dateien(pfad) : [pfad];
  });
}

/**
 * Führt `vite build` (Modus `production`) aus und sucht im Ergebnis nach {@link MOCK_MARKER}.
 *
 * @param {string} projektOrdner - Wurzel des Projekts (mit `vite.config.ts`)
 * @returns {Promise<string[]>} die Funde als `Datei (Marker)` (leer = sauber)
 */
export async function pruefeProduktionsBuild(projektOrdner) {
  const ziel = mkdtempSync(join(tmpdir(), 'svws-foto-build-'));
  // `vite build` setzt NODE_ENV auf `production`; ein danach gestarteter Dev-Server soll davon nichts erben.
  const vorher = process.env.NODE_ENV;
  try {
    await build({
      root: projektOrdner,
      mode: 'production',
      logLevel: 'silent',
      build: { outDir: ziel, emptyOutDir: true, copyPublicDir: false },
    });
    const alle = dateien(ziel);
    if (alle.length === 0) {
      throw new Error('Der Produktions-Build hat keine Dateien erzeugt.');
    }
    return alle.flatMap((datei) => {
      const text = readFileSync(datei, 'utf8');
      return MOCK_MARKER.filter((marker) => text.includes(marker)).map((marker) => `${datei} (${marker})`);
    });
  } finally {
    if (vorher === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = vorher;
    }
    rmSync(ziel, { recursive: true, force: true });
  }
}

// Als Skript: `node dev/mock-svws/pruefe-produktions-build.mjs [projektOrdner]`.
// Endet mit Fehlercode 1, wenn der Build etwas vom Mock enthält. Ein eigener Prozess,
// weil `vite build` den Zustand des Prozesses verändert und ein danach gestarteter
// Dev-Server sich anders verhielte.
if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const funde = await pruefeProduktionsBuild(resolve(process.argv[2] ?? process.cwd()));
  if (funde.length > 0) {
    console.error(`Der Produktions-Build enthält mock-svws: ${funde.join(', ')}`);
    process.exitCode = 1;
  }
}
