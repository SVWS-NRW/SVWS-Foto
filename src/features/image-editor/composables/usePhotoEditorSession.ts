import { watch, type Ref } from 'vue';
import { useEditPreview, type EditPreview } from './useEditPreview';
import { useEditorAutoCrop, type EditorAutoCrop } from './useEditorAutoCrop';
import { useEditorStageSync, type CropStageHandle, type EditorStageSync } from './useEditorStageSync';
import { usePhotoEditor, type PhotoEditor } from './usePhotoEditor';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';

/** Was der Editor-Dialog hereinreicht. */
export interface PhotoEditorSessionInput {
  readonly visible: () => boolean;
  readonly blob: () => Blob | null;
  readonly initialEdit: () => PhotoEdit | null;
  /** Ziel-Kantenlänge (längere Seite) für die Auflösungs-Warnung. */
  readonly targetSize: Ref<number>;
}

/** Rückgabe von {@link usePhotoEditorSession}. */
export interface PhotoEditorSession extends Omit<EditorStageSync, 'forgetStage'> {
  readonly editor: PhotoEditor;
  readonly preview: EditPreview;
  readonly autoCrop: EditorAutoCrop;
  /**
   * Übernimmt den zuletzt aufgezogenen Ausschnitt des Rahmens.
   *
   * @returns die fertige Bearbeitung
   */
  finish(): PhotoEdit;
}

/**
 * Eine Sitzung des Foto-Editors: Bearbeitungszustand, Bild-Ressourcen,
 * Zuschnitt-Rahmen und Auto-Zuschnitt. Beim Öffnen wird das Foto geladen und
 * die Bearbeitung übernommen, beim Schließen werden die Bild-Ressourcen
 * freigegeben.
 *
 * @param input - Eigenschaften des Dialogs
 * @param stage - der Zuschnitt-Rahmen, sobald er eingehängt ist
 */
export function usePhotoEditorSession(
  input: PhotoEditorSessionInput,
  stage: Ref<CropStageHandle | null>
): PhotoEditorSession {
  const editor = usePhotoEditor(input.targetSize);
  const preview = useEditPreview();
  const autoCrop = useEditorAutoCrop(editor, preview, input.blob);
  const { forgetStage, ...sync } = useEditorStageSync(editor, preview, stage);

  watch(input.visible, async (isVisible) => {
    const blob = input.blob();
    if (!isVisible || blob === null) {
      preview.release();
      return;
    }
    autoCrop.autoHint.value = null;
    forgetStage();
    editor.open(input.initialEdit());
    await preview.load(blob);
    await preview.updateDisplay(editor.edit.value.rotation);
    preview.updatePreview(editor.edit.value);
  });

  return {
    editor,
    preview,
    autoCrop,
    ...sync,
    finish(): PhotoEdit {
      const crop = stage.value?.currentCrop() ?? null;
      if (crop !== null) {
        editor.setCrop(crop);
      }
      return editor.edit.value;
    },
  };
}
