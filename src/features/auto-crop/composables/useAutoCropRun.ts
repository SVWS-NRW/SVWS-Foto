import { ref, type Ref } from 'vue';
import { ImageError } from '@/shared/services/image-error.service';
import type { FaceDetectionService } from '../services/face-detection.service';
import type { FaceCropService } from '../services/face-crop.service';
import type { CropRect } from '@/shared/types/photo-edit.types';
import type { AutoCropOutcome, FramingStyle } from '../types/auto-crop.types';

/** Rückgabe von {@link useAutoCropRun}. */
export interface AutoCropRun {
  readonly isDetecting: Ref<boolean>;
  readonly error: Ref<string | null>;
  /**
   * Berechnet den Zuschnitt für ein Bild.
   *
   * @param blob - Bild, auf dem erkannt wird (im Editor das bereits gedrehte Anzeigebild)
   * @param aspectRatio - Zielverhältnis Breite/Höhe
   * @param style - Rahmen-Stil (eng/locker)
   * @returns `cropped` mit dem Zuschnitt, `noFace` oder `superseded`
   * @throws {ImageError} wenn Modell, Dekodierung oder Erkennung scheitern
   */
  computeCropFor(blob: Blob, aspectRatio: number, style: FramingStyle): Promise<AutoCropOutcome<CropRect>>;
}

const SUPERSEDED = { status: 'superseded' } as const;

/**
 * Ein Erkennungslauf des Auto-Zuschnitts mit UI-Zustand (läuft/Fehler).
 *
 * Jeder Lauf bekommt eine laufende Nummer. Startet der Anwender einen zweiten
 * Lauf, bevor der erste zurück ist, meldet der ältere `superseded` und schreibt
 * weder Ergebnis noch Fehler noch `isDetecting` zurück.
 *
 * @param detector - Gesichtserkennung
 * @param cropper - Zuschnitt-Geometrie
 */
export function useAutoCropRun(detector: FaceDetectionService, cropper: FaceCropService): AutoCropRun {
  const isDetecting = ref(false);
  const error = ref<string | null>(null);
  /** Laufende Nummer des jüngsten Laufs; ältere Läufe gelten als überholt. */
  let generation = 0;

  async function computeCropFor(
    blob: Blob,
    aspectRatio: number,
    style: FramingStyle
  ): Promise<AutoCropOutcome<CropRect>> {
    const run = ++generation;
    isDetecting.value = true;
    error.value = null;
    try {
      const { faces, image } = await detector.detect(blob);
      if (run !== generation) {
        return SUPERSEDED;
      }
      const primary = cropper.selectPrimaryFace(faces);
      return primary === null
        ? { status: 'noFace' }
        : { status: 'cropped', value: cropper.computeCrop(primary, image, aspectRatio, style) };
    } catch (cause: unknown) {
      const failure = classify(cause);
      if (run !== generation) {
        return SUPERSEDED;
      }
      error.value = failure.message;
      throw failure;
    } finally {
      if (run === generation) {
        isDetecting.value = false;
      }
    }
  }

  return { isDetecting, error, computeCropFor };
}

/**
 * Klassifiziert einen Fehlschlag. Die rohe Ursache geht in die Konsole: ein
 * WASM-/Modellfehler bleibt so debugbar, während die Oberfläche nur die
 * klassifizierte Meldung sieht.
 */
function classify(cause: unknown): ImageError {
  const failure = ImageError.from(cause, 'detection');
  console.error('Auto-Zuschnitt fehlgeschlagen:', failure.cause ?? failure);
  return failure;
}
