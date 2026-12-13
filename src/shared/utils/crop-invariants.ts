import { ImageError } from '@/shared/services/image-error.service';
import { ADJUSTMENT_MAX, ADJUSTMENT_MIN, FINE_ROTATION_LIMIT } from '@/shared/types/photo-edit.types';
import type { CropRect, ImageSize, Rotation } from '@/shared/types/photo-edit.types';

/** Die vier vom Modell erlaubten Drehungen (im Uhrzeigersinn). */
const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270];

/**
 * Zulässige Maße überhaupt (auch das „leere“ Bild): endlich und nicht negativ.
 *
 * @param size - zu prüfende Maße
 */
export function isValidSize(size: ImageSize): boolean {
  return Number.isFinite(size.width) && Number.isFinite(size.height) && size.width >= 0 && size.height >= 0;
}

/**
 * Maße, aus denen sich tatsächlich ein Bild zeichnen lässt: mindestens 1 px je
 * Kante. Ein 0-px-Canvas liefert kein JPEG.
 *
 * @param size - zu prüfende Maße
 */
export function isRenderableSize(size: ImageSize): boolean {
  return isValidSize(size) && size.width >= 1 && size.height >= 1;
}

/**
 * Gültiges Seitenverhältnis Breite/Höhe: endlich und echt größer 0.
 *
 * @param aspectRatio - zu prüfendes Verhältnis
 */
export function isValidAspectRatio(aspectRatio: number): boolean {
  return Number.isFinite(aspectRatio) && aspectRatio > 0;
}

/**
 * Verengt einen beliebigen Zahlenwert auf eine erlaubte {@link Rotation}.
 *
 * Werte außerhalb des Modells (auch `NaN`/`Infinity`) fallen auf `0` zurück,
 * statt eine unbrauchbare Transformationsmatrix zu erzeugen.
 *
 * @param rotation - roher Wert, z. B. aus einer geladenen Bearbeitung
 */
export function normalizeRotation(rotation: number): Rotation {
  return ROTATIONS.find((allowed) => allowed === rotation) ?? 0;
}

/**
 * Verengt eine Bildkorrektur (Helligkeit, Kontrast, Sättigung, Schärfe,
 * Farbtemperatur) auf {@link ADJUSTMENT_MIN}..{@link ADJUSTMENT_MAX}.
 *
 * Nicht endliche Werte gelten als „nicht gesetzt“ und ergeben `0` — so kann
 * kein `NaN` in eine Filterzeichenkette oder einen Pixel-Durchlauf geraten.
 *
 * @param value - roher Wert, z. B. aus einem Regler oder einer Analyse
 */
export function normalizeAdjustment(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(ADJUSTMENT_MAX, Math.max(ADJUSTMENT_MIN, value));
}

/**
 * Verengt die Feinrotation auf ± {@link FINE_ROTATION_LIMIT} Grad; nicht
 * endliche Werte ergeben `0`.
 *
 * @param value - roher Winkel in Grad
 */
export function normalizeFineRotation(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(FINE_ROTATION_LIMIT, Math.max(-FINE_ROTATION_LIMIT, value));
}

/**
 * Prüft die vollständige {@link CropRect}-Invariante gegen ein Bild:
 * `left/top >= 0`, `width/height >= 1`, ganzzahlig und vollständig innerhalb
 * der Bildgrenzen.
 *
 * @param crop - zu prüfendes Rechteck
 * @param bounds - Maße des Bildes, in dessen Pixelraum der Zuschnitt liegt
 */
export function isValidCropRect(crop: CropRect, bounds: ImageSize): boolean {
  const values = [crop.left, crop.top, crop.width, crop.height];
  return (
    isRenderableSize(bounds) &&
    values.every((value) => Number.isInteger(value)) &&
    crop.left >= 0 &&
    crop.top >= 0 &&
    crop.width >= 1 &&
    crop.height >= 1 &&
    crop.left + crop.width <= bounds.width &&
    crop.top + crop.height <= bounds.height
  );
}

/**
 * Erzwingt die {@link isValidCropRect}-Invariante — die zentrale Stelle, an der
 * ein gewünschter Zuschnitt auf ein Bild „gezogen“ wird.
 *
 * Total: für **jede** Eingabe kommt ein gültiges Rechteck heraus. Nicht
 * endliche Werte gelten als „nicht gesetzt“ und fallen auf den maximal
 * möglichen Ausschnitt zurück, statt `NaN` in Canvas-Aufrufe zu tragen.
 *
 * @param crop - gewünschtes Rechteck im Pixelraum von `bounds`
 * @param bounds - Maße des Bildes, auf das der Zuschnitt angewendet wird
 * @throws {ImageError} `parameter`, wenn das Bild keine renderbare Fläche hat
 */
export function clampCropRect(crop: CropRect, bounds: ImageSize): CropRect {
  if (!isRenderableSize(bounds)) {
    throw new ImageError('parameter', { detail: 'Das Bild hat keine renderbare Fläche.' });
  }
  const frameWidth = Math.floor(bounds.width);
  const frameHeight = Math.floor(bounds.height);
  const left = clampInteger(crop.left, 0, frameWidth - 1, 0);
  const top = clampInteger(crop.top, 0, frameHeight - 1, 0);
  return {
    left,
    top,
    width: clampInteger(crop.width, 1, frameWidth - left, frameWidth - left),
    height: clampInteger(crop.height, 1, frameHeight - top, frameHeight - top),
  };
}

/**
 * Vergleicht zwei Zuschnitt-Rechtecke feldweise.
 *
 * Gebraucht, um Rückmeldungen des Zuschnitt-Rahmens zu erkennen, die nur den
 * gerade gesetzten Wert wiederholen — sonst schaukeln sich Rahmen und Zustand
 * gegenseitig auf.
 *
 * @param a - erstes Rechteck
 * @param b - zweites Rechteck
 */
export function sameCropRect(a: CropRect, b: CropRect): boolean {
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
}

/** Rundet auf eine ganze Zahl im Intervall; nicht endliche Werte -> `fallback`. */
function clampInteger(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(Math.max(Math.round(value), min), max);
}
