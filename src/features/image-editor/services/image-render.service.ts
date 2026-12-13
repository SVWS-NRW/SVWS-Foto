import { ImageError } from '@/shared/services/image-error.service';
import { decodeImage } from '@/shared/utils/decode-image';
import { CropService } from './crop.service';
import { JpegEncoderService } from './jpeg-encoder.service';
import {
  clampCropRect,
  normalizeAdjustment,
  normalizeFineRotation,
  normalizeRotation,
} from '@/shared/utils/crop-invariants';
import { calculateCanvasFilter } from './image-filter';
import { applyPixelAdjustments } from './image-pixels';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';
import type { CropRect, ImageSize, PhotoEdit, Rotation } from '@/shared/types/photo-edit.types';

/**
 * Die **einzige** Stelle des Projekts, die eine {@link PhotoEdit} auf ein Bild
 * anwendet — für Vorschau **und** Export, im manuellen **und** im automatischen
 * Modus.
 *
 * ## Pipeline
 * ```
 * Original → Dekodieren → Drehung → Feinrotation → Zuschnitt
 *          → Helligkeit/Kontrast/Sättigung → Skalierung
 *          → Weißabgleich → (erst hier) JPEG
 * ```
 * Die ersten fünf Schritte laufen in **einem** Canvas-Durchgang: die
 * Transformationsmatrix bildet den Pixelraum des gedrehten Bildes direkt auf
 * das Ausgabe-Canvas ab, die Farbkorrektur hängt als `context.filter` am selben
 * `drawImage`. Für ein 24-MP-Foto entsteht so kein vollflächiges
 * Zwischen-Canvas. Die Farbtemperatur folgt als Pixel-Durchlauf über das
 * fertige, bereits verkleinerte Bild — genau einmal, in Ausgabeauflösung.
 * JPEG entsteht erst beim Export; die Vorschau bleibt ein Canvas.
 */
export class ImageRenderService {
  /**
   * @param geometry - Geometrie von Drehung, Zuschnitt und Skalierung
   * @param encoder - JPEG-Kodierung des fertigen Canvas
   */
  constructor(
    private readonly geometry: CropService = new CropService(),
    private readonly encoder: JpegEncoderService = new JpegEncoderService()
  ) {}

  /**
   * Rendert die Bearbeitung in ein Canvas — der gemeinsame Kern von Vorschau
   * und Export. **Kein** Encoding, kein Objekt-URL.
   *
   * @param bitmap - dekodiertes Original; bleibt unverändert und wird nicht geschlossen
   * @param edit - Bearbeitungsparameter
   * @param maxSize - optionale Obergrenze der längeren Ausgabeseite
   * @param target - vorhandenes Canvas zum Wiederverwenden (Vorschau: kein DOM-Tausch je Bild)
   * @throws {ImageError} `canvas` oder `parameter`
   */
  renderToCanvas(
    bitmap: ImageBitmap,
    edit: PhotoEdit,
    maxSize?: number,
    target?: HTMLCanvasElement
  ): HTMLCanvasElement {
    const rotation = normalizeRotation(edit.rotation);
    const rotated = this.geometry.rotatedSize({ width: bitmap.width, height: bitmap.height }, rotation);
    const crop = clampCropRect(edit.crop, rotated);
    const scale = this.geometry.outputScale(crop, maxSize);
    const size: ImageSize = {
      width: Math.max(1, Math.round(crop.width * scale)),
      height: Math.max(1, Math.round(crop.height * scale)),
    };

    const canvas = this.prepareCanvas(size, target);
    const context = this.context2d(canvas);
    // Weißer Grund: bei Feinrotation können die Ecken über den Bildinhalt
    // hinausragen. JPEG kennt keine Transparenz, ohne Grund würden sie schwarz.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size.width, size.height);

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.filter = calculateCanvasFilter(edit);
    this.applyTransform(context, edit, { crop, rotated, size, rotation });
    context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);

    this.applyPixels(context, size, edit);
    return canvas;
  }

  /**
   * Rendert die Bearbeitung als JPEG-`Blob` (Export bzw. Thumbnail).
   *
   * @param blob - Originalbild; es wird nicht verändert
   * @param edit - Bearbeitungsparameter
   * @param maxSize - optionale Obergrenze der längeren Ausgabeseite
   * @throws {ImageError} `decode`, `canvas` oder `encode`
   */
  async renderToBlob(blob: Blob, edit: PhotoEdit, maxSize?: number): Promise<Blob> {
    const bitmap = await decodeImage(blob);
    try {
      return await this.encoder.toBlob(this.renderToCanvas(bitmap, edit, maxSize));
    } finally {
      bitmap.close();
    }
  }

  /**
   * Rendert die Bearbeitung als Base64-JPG ohne `data:`-Präfix — das Format des
   * Feldes `foto` der SVWS-Stammdaten.
   *
   * @param blob - Originalbild
   * @param edit - Bearbeitungsparameter
   * @param maxSize - Ziel-Kantenlänge der längeren Seite
   * @throws {ImageError} `decode` oder `canvas`
   */
  async renderToBase64(blob: Blob, edit: PhotoEdit, maxSize?: number): Promise<string> {
    const bitmap = await decodeImage(blob);
    try {
      return this.encoder.toBase64(this.renderToCanvas(bitmap, edit, maxSize));
    } finally {
      bitmap.close();
    }
  }

  /**
   * Rendert das Bild nur grob gedreht (ohne Zuschnitt, ohne Korrekturen) — die
   * Quelle des Zuschnitt-Rahmens, damit dessen Koordinaten im Pixelraum des
   * gedrehten Bildes liegen. Eine **temporäre Darstellung**, die das Original
   * nie ersetzt.
   *
   * @param blob - Originalbild
   * @param rotation - grobe Drehung im Uhrzeigersinn
   * @throws {ImageError} `decode`, `canvas` oder `encode`
   */
  async renderRotated(blob: Blob, rotation: Rotation): Promise<Blob> {
    return this.renderToBlob(blob, createPhotoEdit({ rotation: normalizeRotation(rotation) }));
  }

  /**
   * Setzt die Transformationskette: Ausgabeskalierung, Versatz des Zuschnitts,
   * Feinrotation um die Mitte des Zuschnitts, grobe Drehung um die Bildmitte.
   *
   * Die Reihenfolge ist bindend — jede andere verschiebt den Ausschnitt.
   */
  private applyTransform(
    context: CanvasRenderingContext2D,
    edit: PhotoEdit,
    geometry: { crop: CropRect; rotated: ImageSize; size: ImageSize; rotation: Rotation }
  ): void {
    const { crop, rotated, size, rotation } = geometry;
    context.scale(size.width / crop.width, size.height / crop.height);
    context.translate(-crop.left, -crop.top);

    const fine = normalizeFineRotation(edit.fineRotation);
    if (fine !== 0) {
      const centerX = crop.left + crop.width / 2;
      const centerY = crop.top + crop.height / 2;
      const cover = this.geometry.coverScale(crop, fine);
      context.translate(centerX, centerY);
      context.rotate((fine * Math.PI) / 180);
      context.scale(cover, cover);
      context.translate(-centerX, -centerY);
    }

    context.translate(rotated.width / 2, rotated.height / 2);
    context.rotate((rotation * Math.PI) / 180);
  }

  /** Weißabgleich auf dem fertigen Bild — nur wenn nötig. */
  private applyPixels(context: CanvasRenderingContext2D, size: ImageSize, edit: PhotoEdit): void {
    if (normalizeAdjustment(edit.temperature) === 0) {
      return;
    }
    const data = context.getImageData(0, 0, size.width, size.height);
    applyPixelAdjustments(data.data, size, edit);
    context.putImageData(data, 0, 0);
  }

  /** Legt das Ausgabe-Canvas an bzw. richtet ein vorhandenes neu ein (Setzen der Maße leert es). */
  private prepareCanvas(size: ImageSize, target?: HTMLCanvasElement): HTMLCanvasElement {
    const canvas = target ?? document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    return canvas;
  }

  private context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const context = canvas.getContext('2d');
    if (context === null) {
      throw new ImageError('canvas');
    }
    return context;
  }
}
