import { watch, type Ref } from 'vue';
import { sameCropRect } from '@/shared/utils/crop-invariants';
import type { CropRect } from '@/shared/types/photo-edit.types';
import type { EditPreview } from './useEditPreview';
import type { PhotoEditor } from './usePhotoEditor';

/** Was der Editor vom Zuschnitt-Rahmen (`EditorCropStage`) braucht. */
export interface CropStageHandle {
  /** Setzt den Rahmen von außen (Auto-Zuschnitt, Rückgängig). */
  setCoordinates(crop: CropRect): void;
  /** Der aktuell aufgezogene Ausschnitt. */
  currentCrop(): CropRect | null;
}

/** Rückgabe von {@link useEditorStageSync}. */
export interface EditorStageSync {
  /** Übernimmt einen im Rahmen aufgezogenen Ausschnitt. */
  onStageChange(crop: CropRect): void;
  /** Nach dem Laden des gedrehten Bildes den vorhandenen Zuschnitt wiederherstellen. */
  onStageReady(): void;
  /** Vergisst die letzte Rückmeldung des Rahmens (neues Bild). */
  forgetStage(): void;
}

/**
 * Hält Bearbeitungszustand, Vorschau und Zuschnitt-Rahmen in Gleichlauf:
 * Grobe Drehung baut die Quelle des Rahmens neu, jede Änderung zeichnet die
 * Vorschau, und ein Ausschnitt aus Historie oder Auto-Zuschnitt wird in den
 * Rahmen zurückgespiegelt — aber nicht der, den der Rahmen selbst gemeldet
 * hat (sonst Rückkopplung).
 *
 * @param editor - Bearbeitungszustand
 * @param preview - Bild-Ressourcen
 * @param stage - der Zuschnitt-Rahmen, sobald er eingehängt ist
 */
export function useEditorStageSync(
  editor: Pick<PhotoEditor, 'edit' | 'setCrop'>,
  preview: Pick<EditPreview, 'updateDisplay' | 'updatePreview'>,
  stage: Ref<CropStageHandle | null>
): EditorStageSync {
  /** Zuletzt vom Zuschnitt-Rahmen gemeldeter Ausschnitt — verhindert Rückkopplung. */
  const fromStage: StageFeedback = { crop: null };
  watchEditor(editor, preview, stage, fromStage);

  return {
    onStageChange(crop: CropRect): void {
      fromStage.crop = crop;
      editor.setCrop(crop);
    },
    onStageReady(): void {
      const crop = editor.edit.value.crop;
      if (Number.isFinite(crop.width)) {
        stage.value?.setCoordinates(crop);
      }
    },
    forgetStage(): void {
      fromStage.crop = null;
    },
  };
}

/** Die letzte Rückmeldung des Zuschnitt-Rahmens. */
interface StageFeedback {
  crop: CropRect | null;
}

/** Verdrahtet Drehung, Vorschau und Zuschnitt mit dem Bearbeitungszustand. */
function watchEditor(
  editor: Pick<PhotoEditor, 'edit'>,
  preview: Pick<EditPreview, 'updateDisplay' | 'updatePreview'>,
  stage: Ref<CropStageHandle | null>,
  fromStage: StageFeedback
): void {
  // Grobe Drehung wechselt den Pixelraum -> Quelle des Zuschnitt-Rahmens neu bauen.
  watch(
    () => editor.edit.value.rotation,
    async (rotation) => {
      fromStage.crop = null;
      await preview.updateDisplay(rotation);
    }
  );

  // Jede Parameteränderung zeichnet die Ergebnis-Vorschau neu (Canvas, kein JPEG).
  watch(
    () => editor.edit.value,
    (edit) => preview.updatePreview(edit)
  );

  // Ausschnitt aus Historie oder Auto-Zuschnitt in den Rahmen zurückspiegeln.
  watch(
    () => editor.edit.value.crop,
    (crop) => {
      if (Number.isFinite(crop.width) && (fromStage.crop === null || !sameCropRect(crop, fromStage.crop))) {
        stage.value?.setCoordinates(crop);
      }
    }
  );
}
