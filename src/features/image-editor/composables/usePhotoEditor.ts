import { computed, type ComputedRef, type Ref } from 'vue';
import { CropService } from '../services/crop.service';
import { usePhotoEditCommands, type PhotoEditCommands } from './usePhotoEditCommands';
import { usePhotoEditState, type PhotoEditState } from './usePhotoEditState';

/** Rückgabe von {@link usePhotoEditor}. */
export interface PhotoEditor extends PhotoEditState, PhotoEditCommands {
  /** Längere Seite des Ausschnitts in Pixeln des Originals. */
  readonly outputLongerSide: ComputedRef<number>;
  /** `true`, wenn der Ausschnitt kleiner als die Zielgröße ist (Hochskalieren droht). */
  readonly isBelowTarget: ComputedRef<boolean>;
}

/**
 * Der **Bearbeitungszustand** des Foto-Editors: eine einzige `PhotoEdit`
 * als Single Source of Truth, dazu Historie, Ausgangszustand und die
 * Auflösungs-Warnung.
 *
 * Hier wird nichts gerendert und kein Bild gehalten — das gerenderte Bild ist
 * nie Zustand, sondern immer Ergebnis (siehe `useEditPreview`). Zustand und
 * Historie liegen in {@link usePhotoEditState}, die Bedienschritte in
 * {@link usePhotoEditCommands}.
 *
 * @param targetSize - konfigurierte Ziel-Kantenlänge, für die Zoom-Warnung
 * @param geometry - Geometrie-Dienst (Auflösungsberechnung)
 */
export function usePhotoEditor(
  targetSize: Ref<number>,
  geometry: CropService = new CropService()
): PhotoEditor {
  const state = usePhotoEditState();
  const { edit } = state;
  return {
    ...state,
    ...usePhotoEditCommands(state),
    outputLongerSide: computed(() => Math.round(geometry.outputLongerSide(edit.value.crop))),
    isBelowTarget: computed(() => geometry.isBelowTarget(edit.value.crop, targetSize.value)),
  };
}
