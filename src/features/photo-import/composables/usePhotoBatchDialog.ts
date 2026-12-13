import { ref, type Ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { PhotoImportViewService } from '../services/photo-import-view.service';
import { PhotoTileInteractionService } from '../services/photo-tile-interaction.service';
import type { PhotoBatchOptions, PhotoBatchResult } from '../types/photo-import.types';
import type { PhotoImport } from './usePhotoImport';

/** Zustand und Aktionen des Stapellauf-Dialogs (Aufrichten und/oder Auto-Zuschnitt). */
export interface PhotoBatchDialog {
  readonly visible: Ref<boolean>;
  readonly isRunning: Ref<boolean>;
  readonly progress: Ref<number>;
  readonly result: Ref<PhotoBatchResult | null>;
  /** Bei Mehrfachauswahl beim Öffnen: nur die markierten Kacheln; sonst alle (`null`). */
  readonly scopeIds: Ref<string[] | null>;
  /** Öffnet die Stapelverarbeitung (Werkzeugleiste bzw. Menüleiste). */
  open(): void;
  /** Startet den Lauf und meldet das Ergebnis. */
  run(options: Omit<PhotoBatchOptions, 'tileIds'>): Promise<void>;
}

const view = new PhotoImportViewService();
const interaction = new PhotoTileInteractionService();

/**
 * Stapellauf-Dialog des Foto-Bereichs.
 *
 * @param photoImport - der Foto-Import des Bereichs
 */
export function usePhotoBatchDialog(photoImport: Pick<PhotoImport, 'runBatch'>): PhotoBatchDialog {
  const staging = usePhotoStagingStore();
  const toast = useToast();
  const dialog = {
    visible: ref(false),
    isRunning: ref(false),
    progress: ref(0),
    result: ref<PhotoBatchResult | null>(null),
    scopeIds: ref<string[] | null>(null),
  };

  async function run(options: Omit<PhotoBatchOptions, 'tileIds'>): Promise<void> {
    dialog.isRunning.value = true;
    dialog.result.value = null;
    try {
      const ergebnis = await photoImport.runBatch(
        { ...options, tileIds: dialog.scopeIds.value ?? undefined },
        (value) => (dialog.progress.value = value)
      );
      dialog.result.value = ergebnis;
      toast.add(view.batchToast(ergebnis));
    } finally {
      dialog.isRunning.value = false;
    }
  }

  return {
    ...dialog,
    open: (): void => {
      dialog.result.value = null;
      dialog.progress.value = 0;
      dialog.scopeIds.value = interaction.batchScope(staging.hasMultiSelection, staging.selectedTileIds);
      dialog.visible.value = true;
    },
    run,
  };
}
