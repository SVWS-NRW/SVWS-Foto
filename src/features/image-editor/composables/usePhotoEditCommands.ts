import { normalizeRotation, sameCropRect } from '@/shared/utils/crop-invariants';
import {
  NEUTRAL_ADJUSTMENTS,
  WHOLE_IMAGE,
  type CropRect,
  type PhotoAdjustments,
} from '@/shared/types/photo-edit.types';
import type { PhotoEditState } from './usePhotoEditState';

/** Rückgabe von {@link usePhotoEditCommands}. */
export interface PhotoEditCommands {
  /** Setzt den Zuschnitt (Rückmeldung des Zuschnitt-Rahmens). */
  setCrop(crop: CropRect): void;
  /** Setzt das Seitenverhältnis-Preset. */
  setAspect(aspectRatio: number): void;
  /**
   * Dreht um 90 Grad im Uhrzeigersinn. Der Zuschnitt wird dabei verworfen: er
   * lag im Pixelraum der bisherigen Drehung und hätte danach keine Bedeutung.
   */
  rotateQuarter(): void;
  /**
   * Rückt das Bild um `delta` Grad gerade (Feinrotation, additiv).
   *
   * @param delta - Winkeländerung in Grad, z. B. `-1` oder `+5`
   */
  nudgeFineRotation(delta: number): void;
  /** Setzt eine einzelne Bildkorrektur. */
  setAdjustment(name: keyof PhotoAdjustments, value: number): void;
  /** Setzt nur die Bildkorrekturen zurück; Zuschnitt und Drehung bleiben. */
  resetAdjustments(): void;
}

/**
 * Die Bedienschritte des Editors — jeder ist eine benannte Teiländerung über
 * {@link PhotoEditState.apply}.
 *
 * @param state - Bearbeitungszustand
 */
export function usePhotoEditCommands(state: Pick<PhotoEditState, 'edit' | 'apply'>): PhotoEditCommands {
  const { edit, apply } = state;
  return {
    setCrop(crop: CropRect): void {
      if (!sameCropRect(crop, edit.value.crop)) {
        apply({ crop }, 'crop');
      }
    },
    setAspect: (aspectRatio): void => apply({ aspectRatio }, 'aspect'),
    rotateQuarter: (): void =>
      apply({ rotation: normalizeRotation((edit.value.rotation + 90) % 360), crop: WHOLE_IMAGE }, 'rotation'),
    nudgeFineRotation: (delta): void =>
      apply({ fineRotation: edit.value.fineRotation + delta }, 'fineRotation'),
    setAdjustment: (name, value): void => apply({ [name]: value }, name),
    resetAdjustments: (): void => apply({ ...NEUTRAL_ADJUSTMENTS }, 'resetAdjustments'),
  };
}
