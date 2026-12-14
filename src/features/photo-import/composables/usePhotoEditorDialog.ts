import { ref, type Ref } from 'vue';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';
import type { PhotoImport } from './usePhotoImport';

/** Zustand und Aktionen des Foto-Editors im Foto-Bereich. */
export interface PhotoEditorDialog {
  readonly visible: Ref<boolean>;
  readonly blob: Ref<Blob | null>;
  readonly initialEdit: Ref<PhotoEdit | null>;
  /**
   * Öffnet den Editor für eine Kachel.
   *
   * @param tileId - Kachel; `null` oder eine Kachel ohne Original tun nichts
   */
  open(tileId: string | null): void;
  /** Übernimmt die Bearbeitung des Editors für die geöffnete Kachel. */
  confirm(edit: PhotoEdit): Promise<void>;
  /** Setzt die Bearbeitung der geöffneten Kachel zurück. */
  reset(): void;
}

/**
 * Verbindet den Foto-Editor mit der Bearbeitungs-Pipeline des Imports.
 *
 * @param photoImport - der Foto-Import des Bereichs
 */
export function usePhotoEditorDialog(
  photoImport: Pick<PhotoImport, 'getOriginalBlob' | 'getEdit' | 'applyEdit' | 'resetEdit'>
): PhotoEditorDialog {
  const visible = ref(false);
  const tileId = ref<string | null>(null);
  const blob = ref<Blob | null>(null);
  const initialEdit = ref<PhotoEdit | null>(null);

  function open(id: string | null): void {
    const original = id === null ? null : photoImport.getOriginalBlob(id);
    if (id === null || original === null) {
      return;
    }
    tileId.value = id;
    blob.value = original;
    initialEdit.value = photoImport.getEdit(id);
    visible.value = true;
  }

  return {
    visible,
    blob,
    initialEdit,
    open,
    confirm: async (edit): Promise<void> => {
      if (tileId.value !== null) {
        await photoImport.applyEdit(tileId.value, edit);
      }
    },
    reset: (): void => {
      if (tileId.value !== null) {
        photoImport.resetEdit(tileId.value);
      }
    },
  };
}
