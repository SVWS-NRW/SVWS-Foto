import { ImageScalingService } from '@/shared/services/image-scaling.service';
import type { PhotoFile } from '@/shared/types/photo-file.types';

/**
 * Kantenlänge der Vorschau-Thumbnails (längere Seite) in Pixel. Klein genug
 * für flüssiges Scrollen, groß genug für die Kachelansicht auf HiDPI.
 */
export const THUMBNAIL_SIZE = 240;

/**
 * Erzeugt verkleinerte Vorschau-Thumbnails der importierten Fotos, damit die
 * Kachelansicht nicht die vollaufgelösten Originale dekodieren muss (das
 * verursacht das Ruckeln beim Scrollen).
 *
 * Die Generierung läuft mit begrenzter Parallelität, damit weder der
 * Hauptthread blockiert noch mehrere hundert Vollbilder gleichzeitig im
 * Speicher liegen. Ein einzelnes fehlerhaftes Bild wird übersprungen (die
 * Kachel fällt dann auf das Original zurück), nicht der ganze Import.
 */
export class PhotoThumbnailService {
  constructor(
    private readonly scaling: ImageScalingService = new ImageScalingService(),
    private readonly concurrency = 3,
    private readonly size = THUMBNAIL_SIZE
  ) {}

  /**
   * Erzeugt für jede Bilddatei ein Thumbnail.
   *
   * @param fotos - eingelesene Bilddateien
   * @param onProgress - optionaler Fortschritts-Callback (0..1)
   * @returns Zuordnung Dateiname -> Thumbnail-`Blob` (fehlgeschlagene fehlen)
   */
  async generate(
    fotos: readonly PhotoFile[],
    onProgress?: (progress: number) => void
  ): Promise<Map<string, Blob>> {
    const result = new Map<string, Blob>();
    if (fotos.length === 0) {
      onProgress?.(1);
      return result;
    }

    let next = 0;
    let fertig = 0;
    const worker = async (): Promise<void> => {
      while (next < fotos.length) {
        const foto = fotos[next++];
        if (foto !== undefined) {
          await this.tryCreate(foto, result);
        }
        onProgress?.(++fertig / fotos.length);
      }
    };

    const workerCount = Math.min(this.concurrency, fotos.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    return result;
  }

  private async tryCreate(foto: PhotoFile, result: Map<string, Blob>): Promise<void> {
    try {
      result.set(foto.fileName, await this.scaling.scaleToBlob(foto.blob, this.size));
    } catch {
      // Fehlerhaftes Bild wird übersprungen; die Kachel nutzt das Original.
    }
  }
}
