import type { FaceDetector } from '@mediapipe/tasks-vision';
import { ImageError } from '@/shared/services/image-error.service';
import { decodeImage } from '@/shared/utils/decode-image';
import type { ImageSize } from '@/shared/types/photo-edit.types';
import type { FaceBox } from '../types/auto-crop.types';
import { FaceBoxService, type DetectionLike } from './face-box.service';
import { FaceTilingService } from './face-tiling.service';
import { MediapipeAssetsService } from './mediapipe-assets.service';

const MIN_CONFIDENCE = 0.5;
/** Größte Kantenlänge, mit der eine Kachel dem Modell vorgelegt wird. */
const TILE_DRAW_SIZE = 256;

/** Erkennungsergebnis samt Bildmaße (für die anschließende Zuschnitt-Rechnung). */
export interface FaceDetectionResult {
  readonly faces: FaceBox[];
  readonly image: ImageSize;
}

/**
 * Dünner Wrapper um den MediaPipe-BlazeFace-Detektor. Lädt Runtime und Modell
 * **lazy** und offline aus den gebündelten Assets und liefert die erkannten
 * Gesichter als {@link FaceBox} zurück — reine Daten, keine Zuschnitt-Logik.
 *
 * Die Umrechnung der Modellausgabe (Pixel-Box, normalisierte Augen) liegt im
 * {@link FaceBoxService} und ist dort unit-getestet; der Modell-/Bitmap-Teil
 * hier nicht (WASM und `createImageBitmap` fehlen in jsdom).
 */
export class FaceDetectionService {
  private detector: FaceDetector | null = null;
  /** Läuft ein Ladevorgang, teilen sich alle Aufrufer dieselbe Zusage. */
  private loading: Promise<FaceDetector> | null = null;

  /**
   * @param boxes - Umrechnung der Modellausgabe
   * @param tiling - Kachelsuche für Gesichter, die im Gesamtbild zu klein sind
   * @param assets - lädt WASM-Runtime und Modell aus den gebündelten Dateien
   */
  constructor(
    private readonly boxes: FaceBoxService = new FaceBoxService(),
    private readonly tiling: FaceTilingService = new FaceTilingService(),
    private readonly assets: MediapipeAssetsService = new MediapipeAssetsService()
  ) {}

  /**
   * Initialisiert den Detektor einmalig. Idempotent **und**
   * nebenläufigkeitssicher: parallele Aufrufe warten auf denselben
   * Ladevorgang, es entsteht nie eine zweite WASM-Instanz.
   *
   * @throws {ImageError} `modelLoad`, wenn Runtime oder Modell fehlen
   */
  async load(): Promise<void> {
    await this.ensureDetector();
  }

  /**
   * Erkennt Gesichter in einem Bild.
   *
   * @param blob - Rohdaten des Bildes
   * @returns Gesichter (in Pixeln des Bildes) samt Bildmaße; `faces` ist leer,
   *          wenn keines gefunden wurde — das ist **kein** Fehler
   * @throws {ImageError} `modelLoad`, `decode` oder `detection`
   */
  async detect(blob: Blob): Promise<FaceDetectionResult> {
    const detector = await this.ensureDetector();
    const bitmap = await decodeImage(blob);
    try {
      return this.detectOn(detector, bitmap, { width: bitmap.width, height: bitmap.height });
    } finally {
      bitmap.close();
    }
  }

  /**
   * Erkennt Gesichter in einem bereits aufbereiteten Bild.
   *
   * Für Fälle, in denen die Anwendung das Bild ohnehin schon gerendert hat —
   * etwa eine gedrehte, verkleinerte Fassung zur Prüfung der Ausrichtung. Spart
   * gegenüber {@link detect} das Kodieren nach JPEG und das erneute Dekodieren.
   *
   * @param source - Canvas mit dem zu prüfenden Bild; bleibt unverändert
   * @returns Gesichter in Pixeln **dieses** Bildes samt seiner Maße
   * @throws {ImageError} `modelLoad` oder `detection`
   */
  async detectInCanvas(source: HTMLCanvasElement): Promise<FaceDetectionResult> {
    const detector = await this.ensureDetector();
    return this.detectOn(detector, source, { width: source.width, height: source.height });
  }

  /** Gibt Modell und WASM-Speicher frei; ein späterer Aufruf lädt neu. */
  dispose(): void {
    this.detector?.close();
    this.detector = null;
    this.loading = null;
  }

  /** Liefert den geladenen Detektor; lädt ihn beim ersten Aufruf. */
  private async ensureDetector(): Promise<FaceDetector> {
    this.loading ??= this.createDetector();
    try {
      this.detector = await this.loading;
      return this.detector;
    } catch (cause: unknown) {
      // Verworfene Zusage nicht festhalten — ein späterer Versuch soll neu laden.
      this.loading = null;
      throw ImageError.from(cause, 'modelLoad');
    }
  }

  /** Lädt die Runtime dynamisch (eigener Chunk) und erzeugt den Detektor. */
  private async createDetector(): Promise<FaceDetector> {
    const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision');
    const assets = await this.assets.load(() => FilesetResolver.isSimdSupported());
    try {
      return await FaceDetector.createFromOptions(assets.fileset, {
        baseOptions: { modelAssetBuffer: assets.model },
        runningMode: 'IMAGE',
        minDetectionConfidence: MIN_CONFIDENCE,
      });
    } finally {
      assets.release();
    }
  }

  /**
   * Erkennt auf einer Quelle und rechnet die Treffer in Gesichtsboxen um. Findet
   * das Gesamtbild kein Gesicht, wird in überlappenden Kacheln weitergesucht.
   */
  private detectOn(
    detector: FaceDetector,
    source: ImageBitmap | HTMLCanvasElement,
    image: ImageSize
  ): FaceDetectionResult {
    const faces = this.facesIn(detector, source, image);
    return { faces: faces.length > 0 ? faces : this.detectInTiles(detector, source, image), image };
  }

  /** Sucht in jeder Kachel und rechnet die Treffer ins Gesamtbild zurück. */
  private detectInTiles(
    detector: FaceDetector,
    source: ImageBitmap | HTMLCanvasElement,
    image: ImageSize
  ): FaceBox[] {
    const tiles = this.tiling.tilesFor(image);
    if (tiles.length === 0) return [];
    const size = Math.min(tiles[0]?.width ?? 0, TILE_DRAW_SIZE);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new ImageError('canvas');
    const faces = tiles.flatMap((tile) => {
      context.drawImage(source, tile.left, tile.top, tile.width, tile.height, 0, 0, size, size);
      const found = this.facesIn(detector, canvas, { width: size, height: size });
      return found.map((face) => this.tiling.toImageSpace(face, tile, size));
    });
    return this.tiling.merge(faces);
  }

  /** Ein Modelldurchlauf, umgerechnet in Gesichtsboxen dieser Quelle. */
  private facesIn(
    detector: FaceDetector,
    source: ImageBitmap | HTMLCanvasElement,
    image: ImageSize
  ): FaceBox[] {
    return this.runDetector(detector, source).flatMap((detection) =>
      this.boxes.fromDetection(detection, image)
    );
  }

  /** Ruft das Modell auf und klassifiziert dessen Ausnahmen. */
  private runDetector(detector: FaceDetector, source: ImageBitmap | HTMLCanvasElement): DetectionLike[] {
    try {
      return detector.detect(source).detections;
    } catch (cause: unknown) {
      throw new ImageError('detection', { cause });
    }
  }
}
