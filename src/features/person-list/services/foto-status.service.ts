import { personApi } from '@/shared/api/person-api.provider';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';

/**
 * Anzahl Schüler je Batch-Anfrage. Der Batch-Endpunkt liefert die vollen
 * Stammdaten inkl. Base64-Foto; ein zu großer Chunk erzeugt Antworten von
 * vielen Megabyte (Payload-Limits; siehe docs/adr/0008).
 */
export const FOTO_STATUS_CHUNK_SIZE = 50;

/**
 * Wie viele Blöcke gleichzeitig laufen. Sequentiell dauerte die Abfrage einer
 * ganzen Schule spürbar lange; mehr als eine Handvoll paralleler Anfragen
 * bringt dagegen wenig und belastet den Server unnötig.
 */
export const FOTO_STATUS_CONCURRENCY = 3;

/**
 * Ermittelt, welche Schüler bereits ein Foto in SVWS besitzen — Grundlage des
 * Foto-Statusicons in der dritten Spalte der Schülerliste.
 *
 * ## Warum das teuer ist
 * Es gibt **keinen** Endpunkt, der nur den Fotostatus liefert. Abgefragt wird
 * `POST /schueler/stammdaten`, und der antwortet mit den **vollständigen**
 * Stammdaten **inklusive Base64-Foto** — die Bilddaten werden hier sofort
 * verworfen, heruntergeladen wurden sie trotzdem. Ein Block zu 50 Schülern
 * bringt damit leicht ein bis zwei Megabyte mit sich.
 *
 * Deshalb wird der Status **nicht** mehr beim Anmelden über die ganze Schule
 * geholt, sondern nur für die gerade sichtbaren (gefilterten) Zeilen — und die
 * Blöcke laufen parallel.
 */
export class FotoStatusService {
  constructor(private readonly api: PersonFotoApi = personApi) {}

  /**
   * Lädt den Fotostatus der übergebenen Schüler.
   *
   * @param ids - Schüler-IDs, für die der Status gebraucht wird
   * @param onProgress - optionaler Fortschritts-Callback (0..1)
   * @returns Menge der IDs mit gespeichertem Foto
   */
  async loadPersonIdsWithPhoto(
    ids: readonly number[],
    onProgress?: (progress: number) => void
  ): Promise<Set<number>> {
    const chunks = this.toChunks(ids, FOTO_STATUS_CHUNK_SIZE);
    const gefunden = new Set<number>();
    if (chunks.length === 0) {
      onProgress?.(1);
      return gefunden;
    }

    let next = 0;
    let fertig = 0;
    const worker = async (): Promise<void> => {
      while (next < chunks.length) {
        const chunk = chunks[next++];
        if (chunk !== undefined) {
          for (const id of await this.api.getPersonIdsWithPhoto(chunk)) {
            gefunden.add(id);
          }
        }
        onProgress?.(++fertig / chunks.length);
      }
    };

    const workerCount = Math.min(FOTO_STATUS_CONCURRENCY, chunks.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    return gefunden;
  }

  /**
   * Zerlegt eine ID-Liste in Blöcke fester Größe.
   *
   * @param ids - vollständige ID-Liste
   * @param size - maximale Blockgröße (> 0)
   */
  toChunks(ids: readonly number[], size: number): number[][] {
    if (size <= 0) {
      throw new RangeError('Die Chunk-Größe muss größer als 0 sein.');
    }
    const chunks: number[][] = [];
    for (let start = 0; start < ids.length; start += size) {
      chunks.push(ids.slice(start, start + size));
    }
    return chunks;
  }
}
