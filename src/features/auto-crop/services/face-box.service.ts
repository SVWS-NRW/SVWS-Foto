import type { ImageSize } from '@/shared/types/photo-edit.types';
import type { FaceBox } from '../types/auto-crop.types';

/**
 * Die beiden Augen-Landmarks von BlazeFace. Welcher Index links und welcher
 * rechts ist, bleibt bewusst offen: verwendet wird nur der **Mittelpunkt**
 * beider Punkte, und der ist von der Reihenfolge unabhängig. Damit hängt nichts
 * an einer Zusicherung, die das Modell nicht dokumentiert.
 */
const EYE_KEYPOINTS = [0, 1] as const;

/** Rohe Gesichtsbox in Pixeln, wie sie das Modell liefert. */
export interface RawBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Die beiden Augen-Landmarks, normalisiert auf [0..1] des Eingabebildes. */
export interface RawEyes {
  readonly firstX: number;
  readonly firstY: number;
  readonly secondX: number;
  readonly secondY: number;
}

/** Minimale Ausschnitte der MediaPipe-Typen — nur, was hier gelesen wird. */
interface RawBoxLike {
  readonly originX: number;
  readonly originY: number;
  readonly width: number;
  readonly height: number;
}
interface KeypointLike {
  readonly x: number;
  readonly y: number;
}
interface CategoryLike {
  readonly score?: number | undefined;
}

/** Eine MediaPipe-Detektion, soweit sie hier gelesen wird. */
export interface DetectionLike {
  readonly boundingBox?: RawBoxLike | undefined;
  readonly keypoints: readonly KeypointLike[];
  readonly categories?: readonly CategoryLike[] | undefined;
}

/**
 * Rechnet MediaPipe-Detektionen in {@link FaceBox}-Daten um — reine, testbare
 * Umrechnung ohne Modell.
 *
 * ## Koordinaten (geprüft gegen `@mediapipe/tasks-vision` 0.10.x)
 * `Detection.boundingBox` ist in **Pixeln des übergebenen Bildes** angegeben
 * (`originX`/`originY` = linke obere Ecke), `Detection.keypoints` dagegen als
 * `NormalizedKeypoint` in **[0..1]** — bei Randgesichtern auch knapp daneben.
 * Die Box darf über den Bildrand hinausragen und wird hier **nicht**
 * beschnitten, damit die Gesichtsmitte erhalten bleibt; das Einpassen ist Sache
 * des `FaceCropService`.
 */
export class FaceBoxService {
  /**
   * Baut eine {@link FaceBox} aus roher Pixel-Box und normalisierten Augen.
   *
   * @param box - Gesichtsbox in Pixeln des Eingabebildes
   * @param eyes - normalisierte Augen-Landmarks ([0..1]) oder `null`
   * @param image - Bildmaße (zur Skalierung der Augen auf Pixel)
   * @param score - Sicherheit des Modells, falls mitgeliefert
   * @returns die Box oder `null`, wenn sie keine brauchbare Fläche beschreibt
   */
  buildFaceBox(box: RawBox, eyes: RawEyes | null, image: ImageSize, score?: number): FaceBox | null {
    const values = [box.left, box.top, box.width, box.height];
    if (!values.every((value) => Number.isFinite(value)) || box.width <= 0 || box.height <= 0) {
      return null;
    }
    const base: FaceBox = {
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
      ...(score !== undefined && Number.isFinite(score) ? { score } : {}),
    };
    if (eyes === null) {
      return base;
    }
    const eyesX = ((eyes.firstX + eyes.secondX) / 2) * image.width;
    const eyesY = ((eyes.firstY + eyes.secondY) / 2) * image.height;
    if (!Number.isFinite(eyesX) || !Number.isFinite(eyesY)) {
      return base;
    }
    return { ...base, eyesX, eyesY };
  }

  /**
   * Extrahiert Box + Augen aus einer MediaPipe-Detektion.
   *
   * @param detection - Detektion des Modells
   * @param image - Maße des Bildes, auf dem erkannt wurde
   * @returns das Gesicht als einelementige Liste; leer, wenn die Box fehlt oder ungültig ist
   */
  fromDetection(detection: DetectionLike, image: ImageSize): FaceBox[] {
    const bb = detection.boundingBox;
    if (bb === undefined) {
      return [];
    }
    const box: RawBox = { left: bb.originX, top: bb.originY, width: bb.width, height: bb.height };
    const score = detection.categories?.[0]?.score;
    const face = this.buildFaceBox(box, this.readEyes(detection.keypoints), image, score);
    return face === null ? [] : [face];
  }

  /** Liest die Augen-Landmarks aus, falls beide vorhanden und brauchbar sind. */
  private readEyes(keypoints: readonly KeypointLike[]): RawEyes | null {
    const first = keypoints[EYE_KEYPOINTS[0]];
    const second = keypoints[EYE_KEYPOINTS[1]];
    if (first === undefined || second === undefined) {
      return null;
    }
    if (![first.x, first.y, second.x, second.y].every((value) => Number.isFinite(value))) {
      return null;
    }
    return { firstX: first.x, firstY: first.y, secondX: second.x, secondY: second.y };
  }
}
