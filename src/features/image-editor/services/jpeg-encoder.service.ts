import { ImageError } from '@/shared/services/image-error.service';

/** JPEG-Qualität der gerenderten Bilder (Editor-Vorschau wie Endergebnis). */
const JPEG_QUALITY = 0.92;

/**
 * Kodiert ein fertig gerendertes Canvas als JPEG — der letzte Schritt der
 * Render-Pipeline, erst beim Export.
 */
export class JpegEncoderService {
  /**
   * Kodiert ein Canvas als JPEG-`Blob`.
   *
   * @throws {ImageError} `encode`, wenn der Browser kein Ergebnis liefert
   */
  toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result === null ? reject(new ImageError('encode')) : resolve(result)),
        'image/jpeg',
        JPEG_QUALITY
      );
    });
  }

  /** Kodiert ein Canvas als Base64-JPG **ohne** `data:`-Präfix. */
  toBase64(canvas: HTMLCanvasElement): string {
    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const komma = dataUrl.indexOf(',');
    return komma === -1 ? dataUrl : dataUrl.slice(komma + 1);
  }
}
