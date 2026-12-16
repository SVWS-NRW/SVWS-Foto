import { ImageError } from './image-error.service';
import { decodeImage } from '@/shared/utils/decode-image';
import type { ImageSize } from '@/shared/types/photo-edit.types';

/** Kleinste zulässige Zielgröße der längeren Seite (Handbuch 2.3). */
export const MIN_TARGET_SIZE = 160;
/** Größte zulässige Zielgröße der längeren Seite (Handbuch 2.3). */
export const MAX_TARGET_SIZE = 500;
/** JPEG-Qualität beim Reencoding. */
const JPEG_QUALITY = 0.9;

/**
 * Skaliert Fotos vor dem Upload: die längere Seite auf die konfigurierte
 * Zielgröße (160–500 px), die kürzere proportional.
 *
 * Die Berechnung ist eine reine Funktion und damit ohne Canvas testbar; nur
 * das eigentliche Reencoding braucht die Canvas-API des Browsers.
 */
export class ImageScalingService {
  /**
   * Begrenzt eine Benutzereingabe auf das zulässige Intervall.
   *
   * @param targetSize - gewünschte Länge der längeren Seite in Pixel
   * @returns ein Wert zwischen {@link MIN_TARGET_SIZE} und {@link MAX_TARGET_SIZE};
   *          `NaN`/`Infinity`/negative Eingaben fallen auf die Mindestgröße zurück
   */
  clampTargetSize(targetSize: number): number {
    if (!Number.isFinite(targetSize)) {
      return MIN_TARGET_SIZE;
    }
    return Math.min(MAX_TARGET_SIZE, Math.max(MIN_TARGET_SIZE, Math.round(targetSize)));
  }

  /**
   * Berechnet die Zielmaße eines Bildes.
   *
   * @param original - Maße des Originalbildes
   * @param targetSize - Länge der längeren Seite nach der Skalierung
   * @returns die neuen Maße; die kürzere Seite ist mindestens 1 px
   * @remarks Kleinere Bilder werden **nicht** hochskaliert — das erzeugte nur
   *          Unschärfe, ohne Speicher zu sparen. Unbrauchbare Eingaben
   *          (`NaN`, negativ) gelten als 0 und bleiben es.
   */
  computeTargetSize(original: ImageSize, targetSize: number): ImageSize {
    const source: ImageSize = {
      width: this.nonNegative(original.width),
      height: this.nonNegative(original.height),
    };
    const target = this.clampTargetSize(targetSize);
    const longerSide = Math.max(source.width, source.height);
    if (longerSide <= target) {
      return source;
    }
    const faktor = target / longerSide;
    return {
      width: Math.max(1, Math.round(source.width * faktor)),
      height: Math.max(1, Math.round(source.height * faktor)),
    };
  }

  /**
   * Skaliert ein Bild und kodiert es als Base64-JPG — genau das Format, das das
   * Feld `foto` der SVWS-Stammdaten erwartet.
   *
   * @param blob - Rohdaten der Bilddatei
   * @param targetSize - Länge der längeren Seite nach der Skalierung
   * @returns Base64-Nutzdaten ohne `data:`-Präfix
   * @throws {ImageError} `decode` oder `canvas`
   */
  async scaleToBase64(blob: Blob, targetSize: number): Promise<string> {
    const canvas = await this.renderScaled(blob, targetSize);
    return this.toBase64Payload(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
  }

  /**
   * Skaliert ein Bild und liefert es als JPEG-`Blob` — geeignet für eine
   * Vorschau (`URL.createObjectURL`), ohne den Umweg über Base64.
   *
   * @param blob - Rohdaten der Bilddatei
   * @param targetSize - Länge der längeren Seite nach der Skalierung
   * @throws {ImageError} `decode`, `canvas` oder `encode`
   */
  async scaleToBlob(blob: Blob, targetSize: number): Promise<Blob> {
    const canvas = await this.renderScaled(blob, targetSize);
    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result === null ? reject(new ImageError('encode')) : resolve(result)),
        'image/jpeg',
        JPEG_QUALITY
      );
    });
  }

  /** Dekodiert das Bild, skaliert es auf die Zielgröße und liefert das Canvas. */
  private async renderScaled(blob: Blob, targetSize: number): Promise<HTMLCanvasElement> {
    const bitmap = await decodeImage(blob);
    try {
      const size = this.computeTargetSize({ width: bitmap.width, height: bitmap.height }, targetSize);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;

      const context = canvas.getContext('2d');
      if (context === null) {
        throw new ImageError('canvas');
      }
      // Weißer Grund: JPEG kennt keine Transparenz, PNG-Flächen würden sonst schwarz.
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, size.width, size.height);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, size.width, size.height);
      return canvas;
    } finally {
      bitmap.close();
    }
  }

  /**
   * Entfernt den `data:image/jpeg;base64,`-Präfix einer Data-URL.
   *
   * Ein Wert ohne Komma gilt als bereits reine Nutzlast und bleibt unverändert
   * — es wird nie ein zweites Mal kodiert.
   *
   * @param dataUrl - Data-URL, wie sie `canvas.toDataURL()` liefert
   * @returns die reinen Base64-Nutzdaten (ggf. der leere String)
   */
  toBase64Payload(dataUrl: string): string {
    const komma = dataUrl.indexOf(',');
    return komma === -1 ? dataUrl : dataUrl.slice(komma + 1);
  }

  /** Endlicher, nicht negativer Kantenwert; alles andere gilt als 0. */
  private nonNegative(value: number): number {
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  }
}
