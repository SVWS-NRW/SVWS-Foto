import { ImageError } from '@/shared/services/image-error.service';

/**
 * Dekodiert Bilddaten zu einem {@link ImageBitmap} — die **einzige** Stelle des
 * Projekts, die `createImageBitmap` aufruft.
 *
 * ## EXIF-Orientierung
 * `imageOrientation: 'from-image'` wird ausdrücklich gesetzt: Smartphone-Fotos
 * tragen die Aufnahmerichtung als EXIF-Feld, und das Bitmap soll genauso
 * ausgerichtet sein wie das, was der Anwender im `<img>` sieht (dort ist
 * `image-orientation: from-image` der CSS-Standard). Nur dadurch liegen
 * Anzeige-, Zuschnitt- und Renderkoordinaten im selben Raum, und
 * {@link PhotoEdit.rotation} addiert sich nicht ein zweites Mal auf die
 * EXIF-Drehung. Der Wert ist inzwischen zwar auch der Browser-Standard, wird
 * hier aber explizit gesetzt, damit das Verhalten nicht vom Browser abhängt.
 *
 * @param blob - Rohdaten der Bilddatei
 * @returns das dekodierte Bitmap; der Aufrufer ist für `close()` verantwortlich
 * @throws {ImageError} `decode`, wenn die Daten nicht dekodierbar sind oder das
 *         Ergebnis keine renderbare Fläche hat
 */
export async function decodeImage(blob: Blob): Promise<ImageBitmap> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch (cause: unknown) {
    throw new ImageError('decode', { cause });
  }
  if (bitmap.width < 1 || bitmap.height < 1) {
    bitmap.close();
    throw new ImageError('decode', { detail: 'Das Bild hat keine darstellbare Fläche.' });
  }
  return bitmap;
}
