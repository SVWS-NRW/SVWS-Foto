import { ref, type Ref } from 'vue';
import { useAutoCrop, type AutoCrop } from '@/features/auto-crop/composables/useAutoCrop';
import type { FramingStyle } from '@/features/auto-crop/types/auto-crop.types';
import type { EditPreview } from './useEditPreview';
import type { PhotoEditor } from './usePhotoEditor';

/** Rückgabe von {@link useEditorAutoCrop}. */
export interface EditorAutoCrop extends Pick<AutoCrop, 'isDetecting'> {
  readonly framingStyle: Ref<FramingStyle>;
  /** Klassifizierte Fehlermeldung der Erkennung. */
  readonly autoError: Ref<string | null>;
  /** Hinweis, wenn kein Gesicht gefunden wurde. */
  readonly autoHint: Ref<string | null>;
  /**
   * Legt den Ausschnitt automatisch um das erkannte Gesicht. Erkannt wird auf
   * dem bereits grob gedrehten Anzeigebild, damit die Koordinaten im selben
   * Pixelraum liegen wie der Zuschnitt-Rahmen. Die Bildkorrekturen bleiben
   * unberührt.
   */
  run(): Promise<void>;
}

/**
 * Der Auto-Zuschnitt im Editor.
 *
 * @param editor - Bearbeitungszustand
 * @param preview - Bild-Ressourcen (liefert das Anzeigebild)
 * @param fallback - liefert das Original, falls noch kein Anzeigebild vorliegt
 * @param autoCrop - Gesichtserkennung und Zuschnitt (vor allem für Tests)
 */
export function useEditorAutoCrop(
  editor: Pick<PhotoEditor, 'edit' | 'setCrop'>,
  preview: Pick<EditPreview, 'displayBlob'>,
  fallback: () => Blob | null,
  autoCrop: AutoCrop = useAutoCrop()
): EditorAutoCrop {
  const framingStyle = ref<FramingStyle>('passport');
  const autoHint = ref<string | null>(null);

  async function run(): Promise<void> {
    const blob = preview.displayBlob() ?? fallback();
    if (blob === null) {
      return;
    }
    autoHint.value = null;
    try {
      const outcome = await autoCrop.computeCropFor(blob, editor.edit.value.aspectRatio, framingStyle.value);
      if (outcome.status === 'superseded') {
        return;
      }
      if (outcome.status === 'noFace') {
        autoHint.value = 'Kein Gesicht erkannt — bitte manuell zuschneiden.';
        return;
      }
      editor.setCrop(outcome.value);
    } catch {
      // Die klassifizierte Meldung steht bereits in `autoError`.
    }
  }

  return { framingStyle, autoHint, isDetecting: autoCrop.isDetecting, autoError: autoCrop.error, run };
}
