import { assetUrl } from '@/shared/utils/asset-url';

/**
 * Ordner der gebündelten MediaPipe-Dateien (erzeugt von `scripts/copy-mediapipe-wasm.mjs`).
 *
 * Alle Dateien enden auf `.js`, auch die Binärdateien (WASM-Runtime, Modell): Der SVWS-Server
 * liefert unter `/app/<werkzeug>/` nur bestimmte Endungen aus, `.wasm` und `.tflite` gehören
 * nicht dazu. Die Bytes bleiben unverändert und werden hier per `fetch` gelesen.
 */
const ASSET_DIR = 'mediapipe';
const MODEL_FILE = 'blaze_face_short_range.tflite.js';

/** Die beiden Runtime-Varianten; welche passt, entscheidet die SIMD-Unterstützung des Browsers. */
const RUNTIME_SIMD = 'vision_wasm_internal';
const RUNTIME_NO_SIMD = 'vision_wasm_nosimd_internal';

/** Liest eine Datei als Bytes. */
export type FetchBytes = (url: string) => Promise<Uint8Array>;

/** Was MediaPipe zum Erzeugen des Detektors braucht. */
export interface MediapipeAssets {
  /** Fileset für `FaceDetector.createFromOptions` (Loader-Skript und WASM als Blob-URL). */
  readonly fileset: { readonly wasmLoaderPath: string; readonly wasmBinaryPath: string };
  /** Das BlazeFace-Modell. */
  readonly model: Uint8Array;
  /** Gibt die Blob-URL der Runtime frei; nach dem Erzeugen des Detektors aufrufen. */
  release(): void;
}

/** Liest über `fetch`; wirft bei HTTP-Fehlern statt eine Fehlerseite als Bytes zu liefern. */
async function fetchBytesOverHttp(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Lädt WASM-Runtime und Modell der Gesichtserkennung aus den gebündelten Dateien — im
 * Desktop-Paket, in der Web-App auf beliebigem Webserver und unter `/app/<werkzeug>/` des
 * SVWS-Servers gleichermaßen. Es gibt keine Netzabfrage außerhalb der Anwendung.
 */
export class MediapipeAssetsService {
  /**
   * @param fetchBytes - Lesezugriff auf eine Datei (in Tests ersetzt)
   * @param createObjectUrl - erzeugt die Blob-URL der Runtime
   * @param revokeObjectUrl - gibt sie wieder frei
   */
  constructor(
    private readonly fetchBytes: FetchBytes = fetchBytesOverHttp,
    private readonly createObjectUrl: (blob: Blob) => string = (blob) => URL.createObjectURL(blob),
    private readonly revokeObjectUrl: (url: string) => void = (url) => URL.revokeObjectURL(url)
  ) {}

  /**
   * Lädt Runtime und Modell.
   *
   * @param hasSimd - ob der Browser WebAssembly-SIMD kann (`FilesetResolver.isSimdSupported`)
   * @throws {Error} wenn eine Datei fehlt oder nicht lesbar ist
   */
  async load(hasSimd: () => Promise<boolean>): Promise<MediapipeAssets> {
    const runtime = (await hasSimd()) ? RUNTIME_SIMD : RUNTIME_NO_SIMD;
    const [wasm, model] = await Promise.all([
      this.fetchBytes(this.url(`${runtime}.wasm.js`)),
      this.fetchBytes(this.url(MODEL_FILE)),
    ]);
    const wasmBinaryPath = this.createObjectUrl(new Blob([wasm as BlobPart], { type: 'application/wasm' }));
    return {
      fileset: { wasmLoaderPath: this.url(`${runtime}.js`), wasmBinaryPath },
      model,
      release: () => this.revokeObjectUrl(wasmBinaryPath),
    };
  }

  /** URL einer Datei im MediaPipe-Ordner, relativ zum Dokument. */
  private url(file: string): string {
    return assetUrl(`${ASSET_DIR}/${file}`);
  }
}
