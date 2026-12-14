import { FaceDetectionService } from './face-detection.service';

/** Gemeinsame Instanz der Anwendung (siehe {@link sharedFaceDetectionService}). */
let shared: FaceDetectionService | null = null;

/**
 * Liefert die gemeinsame {@link FaceDetectionService}-Instanz: Editor und
 * Stapelverarbeitung teilen sich einen Detektor, damit die ~21 MB WASM-Runtime
 * nur einmal im Speicher liegen. Tests erzeugen weiterhin eigene Instanzen.
 */
export function sharedFaceDetectionService(): FaceDetectionService {
  shared ??= new FaceDetectionService();
  return shared;
}
