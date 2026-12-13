import { ref, type Ref } from 'vue';
import type { WebcamService } from '../services/webcam.service';
import type { CaptureFrame, Rotation } from '../types/webcam.types';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import type { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';
import { usePersonListStore } from '@/stores/person-list.facade';

/** Was {@link useStillCapture} braucht. */
export interface StillCaptureDeps {
  readonly webcam: WebcamService;
  readonly api: PersonFotoApi;
  readonly errors: ApiErrorMessageService;
  /** Ziel einer Fehlermeldung (geteilt mit dem Kamerastream). */
  readonly errorMessage: Ref<string | null>;
  readonly frame: Ref<CaptureFrame>;
  readonly rotation: Ref<Rotation>;
}

/** Rückgabe von {@link useStillCapture}. */
export interface StillCapture {
  readonly capturedPreview: Ref<string | null>;
  readonly isSaving: Ref<boolean>;
  /** Hält den aktuellen Ausschnitt als Standbild fest. */
  capture(video: HTMLVideoElement): void;
  /**
   * Speichert das aufgenommene Standbild direkt an der gewählten Person und
   * vermerkt es im Fotostatus des aktiven Personenkreises.
   *
   * @param idSchueler - interne ID der Person (Schüler oder Lehrkraft)
   * @returns `true`, wenn gespeichert wurde
   */
  saveTo(idSchueler: number): Promise<boolean>;
}

/**
 * Das aufgenommene Standbild: festhalten und einzeln pro Schüler speichern
 * (kein Sammel-Speichern).
 *
 * @param deps - Dienste und der geteilte Zustand der Aufnahme
 */
export function useStillCapture(deps: StillCaptureDeps): StillCapture {
  const { errorMessage } = deps;
  const capturedPreview = ref<string | null>(null);
  const isSaving = ref(false);
  let capturedBase64: string | null = null;

  async function saveTo(idSchueler: number): Promise<boolean> {
    if (capturedBase64 === null) {
      errorMessage.value = 'Es wurde noch kein Foto aufgenommen.';
      return false;
    }
    isSaving.value = true;
    errorMessage.value = null;
    try {
      await deps.api.patchFoto({ id: idSchueler, foto: capturedBase64 });
      // Erst jetzt bestimmt: der Store des aktiven Personenkreises.
      usePersonListStore().markHasFoto(idSchueler);
      capturedPreview.value = null;
      capturedBase64 = null;
      return true;
    } catch (cause: unknown) {
      errorMessage.value = deps.errors.toMessage(cause);
      return false;
    } finally {
      isSaving.value = false;
    }
  }

  return {
    capturedPreview,
    isSaving,
    capture(video: HTMLVideoElement): void {
      capturedBase64 = deps.webcam.capture(video, deps.frame.value, deps.rotation.value);
      capturedPreview.value = `data:image/jpeg;base64,${capturedBase64}`;
    },
    saveTo,
  };
}
