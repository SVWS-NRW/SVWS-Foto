import { ref, type Ref } from 'vue';
import { personApi } from '@/shared/api/person-api.provider';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';
import { usePersonListStore } from '@/stores/person-list.facade';

/** Ergebnis eines Löschlaufs. */
export interface PhotoRemovalResult {
  /** Anzahl Schüler, deren Foto entfernt wurde. */
  readonly deleted: number;
  /** Meldung, falls der Lauf abgebrochen ist; sonst `null`. */
  readonly errorMessage: string | null;
}

/** Rückgabe von {@link usePersonPhotoRemoval}. */
export interface PersonPhotoRemoval {
  readonly isRunning: Ref<boolean>;
  readonly progress: Ref<number>;
  /**
   * Entfernt die gespeicherten Fotos der übergebenen Schüler.
   *
   * @param ids - Schüler-IDs; ohne gespeichertes Foto schadet ein Eintrag nicht
   * @param onProgress - Fortschritt 0..1
   */
  remove(ids: readonly number[], onProgress?: (value: number) => void): Promise<PhotoRemovalResult>;
}

/** Rückruf mit dem Fortschritt von 0 bis 1. */
type ProgressCallback = (value: number) => void;

/**
 * Löscht in SVWS **gespeicherte** Fotos — einzeln oder für eine ganze Auswahl.
 *
 * Gelöscht wird über dieselbe Schnittstelle wie beim Speichern, nur mit
 * `foto: null`. Das ist **endgültig**: Der SVWS-Server kennt keinen Papierkorb
 * und keine Versionierung, und SVWS Foto hält keine Kopie. Die
 * Sicherheitsabfrage gehört deshalb zwingend in die Oberfläche
 * (`DeletePhotosDialog`), nicht hierher.
 *
 * Große Auswahlen laufen in Blöcken der zulässigen Größe (`api.chunkSize`,
 * bei Lehrkräften eines je Aufruf); bereits
 * gelöschte Blöcke bleiben gelöscht, wenn ein späterer scheitert — der
 * Rückgabewert nennt die tatsächliche Anzahl.
 *
 * @param api - Foto-Endpunkte des aktiven Personenkreises
 */
export function usePersonPhotoRemoval(api: PersonFotoApi = personApi): PersonPhotoRemoval {
  const errors = new ApiErrorMessageService();

  const isRunning = ref(false);
  const progress = ref(1);

  async function remove(ids: readonly number[], onProgress?: ProgressCallback): Promise<PhotoRemovalResult> {
    if (ids.length === 0) {
      return { deleted: 0, errorMessage: null };
    }
    const chunks = toChunks(ids, api.chunkSize);
    let deleted = 0;
    // Erst beim Lauf bestimmt: der Store des aktiven Personenkreises.
    const store = usePersonListStore();

    isRunning.value = true;
    progress.value = 0;
    try {
      for (const [index, chunk] of chunks.entries()) {
        await api.patchFotosBatch(chunk.map((id) => ({ id, foto: null })));
        // Erst nach der bestätigten Antwort: sonst zeigte die Ampel „kein Foto“,
        // obwohl der Server den Block abgelehnt hat.
        chunk.forEach((id) => store.markHasNoFoto(id));
        deleted += chunk.length;
        progress.value = (index + 1) / chunks.length;
        onProgress?.(progress.value);
      }
      return { deleted, errorMessage: null };
    } catch (cause: unknown) {
      console.error('Fotos konnten nicht gelöscht werden:', cause);
      return { deleted, errorMessage: errors.toMessage(cause) };
    } finally {
      isRunning.value = false;
      progress.value = 1;
    }
  }

  return { isRunning, progress, remove };
}

/** Zerlegt die ID-Liste in Blöcke fester Größe. */
function toChunks(ids: readonly number[], size: number): number[][] {
  const chunks: number[][] = [];
  for (let start = 0; start < ids.length; start += size) {
    chunks.push([...ids.slice(start, start + size)]);
  }
  return chunks;
}
