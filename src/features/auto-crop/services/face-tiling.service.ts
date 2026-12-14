import type { CropRect, ImageSize } from '@/shared/types/photo-edit.types';
import type { FaceBox } from '../types/auto-crop.types';

/** Kachelkante als Anteil der kurzen Bildseite. */
const TILE_SHARE = 1 / 3;
/** Unter dieser Kachelkante (Pixel) lohnt das Kacheln nicht — das Bild ist schon klein. */
const MIN_TILE_SIDE = 96;
/** Ab dieser Überdeckung gelten zwei Treffer als dasselbe Gesicht. */
const SAME_FACE_IOU = 0.3;

/**
 * Geometrie der Kachelsuche für kleine Gesichter.
 *
 * BlazeFace (Kurzdistanz) findet Gesichter, die weniger als etwa ein Achtel der
 * Bildhöhe einnehmen, im Gesamtbild nicht — typisch für selbst aufgenommene
 * Kamerafotos. Dann sucht {@link FaceDetectionService} in überlappenden
 * Ausschnitten weiter; dieser Dienst legt die Ausschnitte fest, rechnet die
 * Treffer ins Gesamtbild zurück und fasst doppelte Treffer zusammen.
 */
export class FaceTilingService {
  /**
   * Legt quadratische Kacheln über das Bild: Kante ein Drittel der kurzen
   * Seite, halbe Überlappung, die letzte Kachel je Achse bündig am Rand.
   *
   * @param image - Maße des Gesamtbildes
   * @returns Kacheln in Pixeln des Gesamtbildes; leer bei kleinen Bildern
   */
  tilesFor(image: ImageSize): CropRect[] {
    const side = Math.round(Math.min(image.width, image.height) * TILE_SHARE);
    if (side < MIN_TILE_SIDE) return [];
    const lefts = this.positions(image.width, side);
    const tops = this.positions(image.height, side);
    return tops.flatMap((top) => lefts.map((left) => ({ left, top, width: side, height: side })));
  }

  /**
   * Rechnet einen Treffer aus einer verkleinert gezeichneten Kachel ins Gesamtbild um.
   *
   * @param face - Treffer in Pixeln der gezeichneten Kachel
   * @param tile - Lage der Kachel im Gesamtbild
   * @param drawnSize - Kantenlänge, mit der die Kachel gezeichnet wurde
   * @returns Treffer in Pixeln des Gesamtbildes; die Sicherheit bleibt erhalten
   */
  toImageSpace(face: FaceBox, tile: CropRect, drawnSize: number): FaceBox {
    const scale = tile.width / drawnSize;
    return {
      ...face,
      left: tile.left + face.left * scale,
      top: tile.top + face.top * scale,
      width: face.width * scale,
      height: face.height * scale,
      ...(face.eyesX === undefined ? {} : { eyesX: tile.left + face.eyesX * scale }),
      ...(face.eyesY === undefined ? {} : { eyesY: tile.top + face.eyesY * scale }),
    };
  }

  /**
   * Fasst Treffer zusammen, die dasselbe Gesicht zeigen (Non-Maximum-Suppression).
   *
   * @param faces - Treffer aus allen Kacheln, in Pixeln des Gesamtbildes
   * @returns je Gesicht der sicherste Treffer, nach Sicherheit absteigend
   */
  merge(faces: readonly FaceBox[]): FaceBox[] {
    const ranked = [...faces].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    const kept: FaceBox[] = [];
    for (const face of ranked) {
      if (kept.every((other) => this.overlap(face, other) <= SAME_FACE_IOU)) kept.push(face);
    }
    return kept;
  }

  /** Startpunkte entlang einer Achse; der letzte schließt bündig mit dem Rand ab. */
  private positions(length: number, side: number): number[] {
    const stride = Math.round(side / 2);
    const starts: number[] = [];
    for (let start = 0; start + side < length; start += stride) starts.push(start);
    const last = Math.max(0, length - side);
    if (starts.at(-1) !== last) starts.push(last);
    return starts;
  }

  /** Überdeckung zweier Boxen (Schnittfläche durch Vereinigungsfläche). */
  private overlap(a: FaceBox, b: FaceBox): number {
    const width = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
    const height = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
    if (width <= 0 || height <= 0) return 0;
    const shared = width * height;
    return shared / (a.width * a.height + b.width * b.height - shared);
  }
}
