import { ref, type Ref } from 'vue';
import { WebcamService } from '../services/webcam.service';
import { CaptureFrameService } from '../services/capture-frame.service';
import { personApi } from '@/shared/api/person-api.provider';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';
import { useCameraStream, type CameraStream } from './useCameraStream';
import { useCaptureGeometry, type CaptureGeometry } from './useCaptureGeometry';
import { useStillCapture, type StillCapture } from './useStillCapture';

/** Rückgabe von {@link useWebcamCapture}. */
export interface WebcamCapture extends CameraStream, CaptureGeometry, StillCapture {
  readonly errorMessage: Ref<string | null>;
}

/**
 * Orchestriert die Webcam-Direktaufnahme: Kamera starten/stoppen, Standbild
 * aufnehmen und einzeln pro Schüler speichern (kein Sammel-Speichern).
 *
 * Stream, Rahmengeometrie und Standbild liegen in je einem Teil-Composable;
 * eine Fehlermeldung teilen sie sich.
 *
 * @param webcam - Kamerazugriff
 * @param api - Foto-Endpunkte des aktiven Personenkreises
 * @param frames - Rahmengeometrie
 */
export function useWebcamCapture(
  webcam: WebcamService = new WebcamService(),
  api: PersonFotoApi = personApi,
  frames: CaptureFrameService = new CaptureFrameService()
): WebcamCapture {
  const errors = new ApiErrorMessageService();
  const errorMessage = ref<string | null>(null);
  const camera = useCameraStream(webcam, errors, errorMessage);
  const geometry = useCaptureGeometry(frames);
  const still = useStillCapture({
    webcam,
    api,
    errors,
    errorMessage,
    frame: geometry.frame,
    rotation: geometry.rotation,
  });
  return { ...camera, ...geometry, ...still, errorMessage };
}
