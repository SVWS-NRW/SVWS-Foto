// Legt die Dateien der Gesichtserkennung nach public/mediapipe/, damit sie offline mitgebündelt
// werden:
//
//   - die vorkompilierte WASM-Runtime aus der npm-Dependency @mediapipe/tasks-vision
//     (reproduzierbar aus der gepinnten Version, deshalb NICHT im Git),
//   - das BlazeFace-Modell aus vendor/mediapipe/ (klein, liegt im Repo).
//
// Alle Dateien enden auf `.js`, auch die Binärdateien (`*.wasm.js`, `*.tflite.js`): Der
// SVWS-Server liefert unter /app/<werkzeug>/ nur bestimmte Endungen aus, `.wasm` und `.tflite`
// gehören nicht dazu. Die Bytes bleiben unverändert; die App liest sie per fetch
// (src/features/auto-crop/services/mediapipe-assets.service.ts).
//
// Läuft bei jedem `npm install` (postinstall) und vor jedem `dev`/`build`.

import { access, copyFile, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtimeDir = resolve(root, 'node_modules/@mediapipe/tasks-vision/wasm');
const dstDir = resolve(root, 'public/mediapipe');

/** Quelle → Zielname. Simd- und Nosimd-Runtime; welche passt, entscheidet die App zur Laufzeit. */
const FILES = [
  [resolve(runtimeDir, 'vision_wasm_internal.js'), 'vision_wasm_internal.js'],
  [resolve(runtimeDir, 'vision_wasm_internal.wasm'), 'vision_wasm_internal.wasm.js'],
  [resolve(runtimeDir, 'vision_wasm_nosimd_internal.js'), 'vision_wasm_nosimd_internal.js'],
  [resolve(runtimeDir, 'vision_wasm_nosimd_internal.wasm'), 'vision_wasm_nosimd_internal.wasm.js'],
  [resolve(root, 'vendor/mediapipe/blaze_face_short_range.tflite'), 'blaze_face_short_range.tflite.js'],
];

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!(await exists(runtimeDir))) {
    console.warn(
      '[copy-mediapipe-wasm] @mediapipe/tasks-vision nicht gefunden — übersprungen. ' +
        'Nach `npm install` erneut ausführen.'
    );
    return;
  }
  // Leeren, damit keine Dateien älterer Stände (z. B. das frühere Unterverzeichnis wasm/) bleiben.
  await rm(dstDir, { recursive: true, force: true });
  await mkdir(dstDir, { recursive: true });
  for (const [source, target] of FILES) {
    await copyFile(source, resolve(dstDir, target));
  }
  console.log(`[copy-mediapipe-wasm] ${FILES.length} Datei(en) nach public/mediapipe/ gelegt.`);
}

main().catch((cause) => {
  console.error('[copy-mediapipe-wasm] fehlgeschlagen:', cause);
  process.exit(1);
});
