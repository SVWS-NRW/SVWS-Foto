import { clampCropRect, normalizeFineRotation, normalizeRotation } from '@/shared/utils/crop-invariants';
import type { CropRect, ImageSize, Rotation } from '@/shared/types/photo-edit.types';

/**
 * Die Geometrie der nicht-destruktiven Bearbeitung: Maße nach der Drehung,
 * Einpassen des Zuschnitts, Ausgabegröße und der Randausgleich der
 * Feinrotation.
 *
 * Bewusst **ohne Canvas** — reine, vollständig testbare Mathematik. Das
 * Zeichnen selbst liegt im {@link ImageRenderService}, der diese Rechnungen
 * benutzt.
 *
 * ## Koordinatensystem
 * Ein {@link CropRect} bezieht sich immer auf den Pixelraum des **grob
 * gedrehten** Bildes. Anzeige- oder CSS-Koordinaten kommen hier nie an.
 */
export class CropService {
  /**
   * Maße des Bildes nach der groben Drehung (bei 90/270 Grad vertauscht).
   *
   * @param source - Originalmaße
   * @param rotation - Drehung im Uhrzeigersinn
   */
  rotatedSize(source: ImageSize, rotation: Rotation): ImageSize {
    const quarter = normalizeRotation(rotation);
    return quarter === 90 || quarter === 270
      ? { width: source.height, height: source.width }
      : { width: source.width, height: source.height };
  }

  /**
   * Beschneidet ein Zuschnitt-Rechteck auf die Bildgrenzen.
   *
   * @param crop - gewünschtes Rechteck
   * @param bounds - Maße des (gedrehten) Bildes
   * @returns ein Rechteck, das die Invariante aus `isValidCropRect` erfüllt
   * @throws {ImageError} `parameter`, wenn `bounds` keine renderbare Fläche hat
   */
  clampCrop(crop: CropRect, bounds: ImageSize): CropRect {
    return clampCropRect(crop, bounds);
  }

  /**
   * Längere Seite des Zuschnitts in nativen Pixeln (verfügbare Auflösung).
   *
   * @param crop - Zuschnitt-Rechteck
   * @returns die längere Kante; `0`, wenn die Werte (noch) unbrauchbar sind
   */
  outputLongerSide(crop: CropRect): number {
    const longer = Math.max(crop.width, crop.height);
    return Number.isFinite(longer) ? Math.max(0, longer) : 0;
  }

  /**
   * Meldet, ob der Zuschnitt für die Zielgröße zu klein ist (das Bild also
   * hochskaliert und dadurch unscharf würde) — Grundlage der Zoom-Warnung.
   *
   * @param crop - aktueller Zuschnitt
   * @param targetSize - Ziel-Kantenlänge der längeren Seite in Pixel
   */
  isBelowTarget(crop: CropRect, targetSize: number): boolean {
    if (!Number.isFinite(targetSize)) {
      return false;
    }
    return this.outputLongerSide(crop) < targetSize;
  }

  /**
   * Verkleinerungsfaktor, um die längere Ausgabeseite auf `maxSize` zu
   * begrenzen. Nie größer als 1 — kleinere Ausschnitte werden **nicht**
   * hochskaliert.
   *
   * @param crop - Zuschnitt in nativen Pixeln
   * @param maxSize - Obergrenze der längeren Ausgabeseite; ohne Angabe 1:1
   */
  outputScale(crop: CropRect, maxSize?: number): number {
    if (maxSize === undefined || !Number.isFinite(maxSize) || maxSize < 1) {
      return 1;
    }
    const longer = this.outputLongerSide(crop);
    return longer < 1 ? 1 : Math.min(1, maxSize / longer);
  }

  /**
   * Vergrößerungsfaktor, der den Zuschnitt bei Feinrotation randlos füllt.
   *
   * Wird der Bildinhalt um den Mittelpunkt des Ausschnitts gedreht, ragen die
   * Ecken des Ausschnitts über den ursprünglichen Inhalt hinaus. Der Faktor ist
   * das Verhältnis der umschließenden Box des gedrehten Rechtecks zum Rechteck
   * selbst — die übliche Rechnung beim Geraderücken.
   *
   * @param crop - Zuschnitt in nativen Pixeln
   * @param fineRotation - Feinrotation in Grad
   * @returns ein Faktor ≥ 1; genau `1` ohne Feinrotation
   */
  coverScale(crop: CropRect, fineRotation: number): number {
    const angle = normalizeFineRotation(fineRotation);
    if (angle === 0 || crop.width < 1 || crop.height < 1) {
      return 1;
    }
    const radians = (angle * Math.PI) / 180;
    const cos = Math.abs(Math.cos(radians));
    const sin = Math.abs(Math.sin(radians));
    const horizontal = (crop.width * cos + crop.height * sin) / crop.width;
    const vertical = (crop.width * sin + crop.height * cos) / crop.height;
    return Math.max(1, horizontal, vertical);
  }
}
