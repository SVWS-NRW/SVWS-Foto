import { ref, type Ref } from 'vue';
import { personApi } from '@/shared/api/person-api.provider';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import { base64ToBlob } from '@/shared/utils/base64';
import { saveFileAs } from '@/shared/utils/save-file-as';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';

/** Zeichen, die in Dateinamen nicht vorkommen dürfen (Windows ist die engste Grenze). */
const VERBOTENE_ZEICHEN = /[\\/:*?"<>|]/g;

/** Schüler, dessen gespeichertes Foto heruntergeladen werden soll. */
export interface DownloadTarget {
  readonly id: number;
  readonly nachname: string;
  readonly vorname: string;
}

/** Ergebnis eines Download-Versuchs. */
export interface PhotoDownload {
  readonly isBusy: Ref<boolean>;
  /** Meldung des letzten Fehlversuchs, sonst `null`. */
  readonly errorMessage: Ref<string | null>;
  download: (student: DownloadTarget) => Promise<boolean>;
}

/**
 * Lädt das in SVWS gespeicherte Foto eines Schülers herunter.
 *
 * Das Foto wird **unverändert** geschrieben, so wie es in der Datenbank liegt:
 * Es ist beim Speichern bereits auf die Zielgröße gebracht worden, und ein
 * erneutes Kodieren würde es nur ein zweites Mal durch JPEG schicken.
 *
 * @param api - Schüler-API; im Test durch eine Attrappe ersetzbar
 */
export function usePersonPhotoDownload(api: PersonFotoApi = personApi): PhotoDownload {
  const errors = new ApiErrorMessageService();
  const isBusy = ref(false);
  const errorMessage = ref<string | null>(null);

  /**
   * Holt das Foto und schreibt es an einen vom Anwender gewählten Ort.
   *
   * @param student - Schüler samt Namen für den Dateivorschlag
   * @returns `true`, wenn eine Datei geschrieben wurde (`false` bei Abbruch **und** im Fehlerfall)
   */
  async function download(student: DownloadTarget): Promise<boolean> {
    errorMessage.value = null;
    isBusy.value = true;
    try {
      const foto = await api.getFoto(student.id);
      if (foto === null) {
        errorMessage.value = 'Zu diesem Schüler ist kein Foto gespeichert.';
        return false;
      }
      const bytes = new Uint8Array(await base64ToBlob(foto).arrayBuffer());
      return await saveFileAs(bytes, dateiname(student));
    } catch (cause: unknown) {
      console.error('Das Foto konnte nicht gespeichert werden:', cause);
      errorMessage.value = errors.toMessage(cause);
      return false;
    } finally {
      isBusy.value = false;
    }
  }

  return { isBusy, errorMessage, download };
}

/**
 * Baut den Dateivorschlag `Nachname_Vorname.jpg`.
 *
 * Umlaute bleiben erhalten — sie sind auf allen Zielsystemen zulässig und der
 * Name soll lesbar sein. Entfernt werden nur Zeichen, die in Pfaden nicht
 * vorkommen dürfen; Leerzeichen werden zu Unterstrichen, damit der Name auch in
 * Skripten und Kommandozeilen handlich bleibt.
 */
function dateiname(student: DownloadTarget): string {
  const roh = `${student.nachname}_${student.vorname}`.replace(VERBOTENE_ZEICHEN, '').replace(/\s+/g, '_');
  const bereinigt = roh.replace(/^[._]+|[._]+$/g, '');
  return `${bereinigt === '' ? `schueler-${student.id}` : bereinigt}.jpg`;
}
