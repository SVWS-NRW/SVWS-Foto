import { ref, onScopeDispose, type Ref } from 'vue';
import type { WebcamService } from '../services/webcam.service';
import type { VideoDevice } from '../types/webcam.types';
import type { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';

/** Rückgabe von {@link useCameraStream}. */
export interface CameraStream {
  readonly devices: Ref<VideoDevice[]>;
  readonly activeDeviceId: Ref<string | null>;
  readonly stream: Ref<MediaStream | null>;
  /** Startet die (optional gewählte) Kamera und aktualisiert die Geräteliste. */
  start(deviceId?: string): Promise<void>;
  /** Stoppt die Kamera und gibt sie frei. */
  stopStream(): void;
}

/**
 * Hält den Kamerastream samt Geräteliste. Beim Verlassen des Scopes wird die
 * Kamera freigegeben.
 *
 * @param webcam - Kamerazugriff
 * @param errors - Übersetzung von Fehlern in Meldungen
 * @param errorMessage - Ziel einer Fehlermeldung (geteilt mit der Aufnahme)
 */
export function useCameraStream(
  webcam: WebcamService,
  errors: ApiErrorMessageService,
  errorMessage: Ref<string | null>
): CameraStream {
  const devices = ref<VideoDevice[]>([]);
  const activeDeviceId = ref<string | null>(null);
  const stream = ref<MediaStream | null>(null);

  function stopStream(): void {
    webcam.stop(stream.value);
    stream.value = null;
  }

  async function start(deviceId?: string): Promise<void> {
    errorMessage.value = null;
    try {
      stopStream();
      stream.value = await webcam.start(deviceId);
      activeDeviceId.value = deviceId ?? null;
      devices.value = await webcam.listDevices();
    } catch (cause: unknown) {
      errorMessage.value = errors.toMessage(cause);
    }
  }

  onScopeDispose(stopStream);

  return { devices, activeDeviceId, stream, start, stopStream };
}
