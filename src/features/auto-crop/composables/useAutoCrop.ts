import { normalizeRotation } from '@/shared/utils/crop-invariants';
import { sharedFaceDetectionService } from '../services/face-detection.provider';
import type { FaceDetectionService } from '../services/face-detection.service';
import { FaceCropService } from '../services/face-crop.service';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';
import type { PhotoEdit, Rotation } from '@/shared/types/photo-edit.types';
import type { AutoCropOutcome, FramingStyle } from '../types/auto-crop.types';
import { useAutoCropRun, type AutoCropRun } from './useAutoCropRun';

/** Rückgabe von {@link useAutoCrop}. */
export interface AutoCrop extends AutoCropRun {
  /**
   * Berechnet aus einem Bild eine vollständige (nicht-destruktive) Bearbeitung.
   *
   * @param blob - Bild, auf dem erkannt wird
   * @param aspectRatio - Zielverhältnis Breite/Höhe
   * @param style - Rahmen-Stil
   * @param rotation - beizubehaltende Drehung (Stapellauf: 0)
   * @returns `cropped` mit der Bearbeitung, `noFace` oder `superseded`
   * @throws {ImageError} wenn Modell, Dekodierung oder Erkennung scheitern
   */
  computeEditFor(
    blob: Blob,
    aspectRatio: number,
    style: FramingStyle,
    rotation: Rotation
  ): Promise<AutoCropOutcome<PhotoEdit>>;
}

/**
 * Stellt den Auto-Zuschnitt bereit: erkennt das Gesicht in einem Bild (offline,
 * per WASM-Modell) und berechnet daraus einen Zuschnitt. Das Ergebnis wird in
 * die bestehende, nicht-destruktive Editor-Pipeline eingespeist — der Editor
 * selbst bleibt unverändert.
 *
 * Delegiert die Erkennung an {@link FaceDetectionService} und die Geometrie an
 * {@link FaceCropService}; hält lediglich den UI-Zustand (läuft/Fehler).
 *
 * ## Veraltete Ergebnisse
 * Jeder Lauf bekommt eine laufende Nummer. Startet der Anwender einen zweiten
 * Lauf (anderes Bild, anderer Rahmen-Stil), bevor der erste zurück ist, meldet
 * der ältere `superseded` und schreibt weder Ergebnis noch Fehler noch
 * `isDetecting` zurück. Damit kann ein spät eintreffendes Ergebnis den
 * aktuellen Zustand nicht mehr überschreiben (siehe {@link useAutoCropRun}).
 *
 * @param detector - Gesichtserkennung (Vorgabe: die gemeinsame Instanz)
 * @param cropper - Zuschnitt-Geometrie
 */
export function useAutoCrop(
  detector: FaceDetectionService = sharedFaceDetectionService(),
  cropper: FaceCropService = new FaceCropService()
): AutoCrop {
  const run = useAutoCropRun(detector, cropper);

  async function computeEditFor(
    blob: Blob,
    aspectRatio: number,
    style: FramingStyle,
    rotation: Rotation
  ): Promise<AutoCropOutcome<PhotoEdit>> {
    const outcome = await run.computeCropFor(blob, aspectRatio, style);
    if (outcome.status !== 'cropped') {
      return outcome;
    }
    const edit = createPhotoEdit({ rotation: normalizeRotation(rotation), crop: outcome.value, aspectRatio });
    return { status: 'cropped', value: edit };
  }

  return { ...run, computeEditFor };
}
