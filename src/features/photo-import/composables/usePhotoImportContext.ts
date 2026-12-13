import { ref, type Ref } from 'vue';
import { PhotoFolderReaderService, type FolderContents } from '@/shared/services/photo-folder-reader.service';
import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import type { useAutoCrop } from '@/features/auto-crop/composables/useAutoCrop';
import { personApi } from '@/shared/api/person-api.provider';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { PhotoBatchSaveService } from '../services/photo-batch-save.service';
import { PhotoThumbnailService } from '../services/photo-thumbnail.service';
import { usePhotoAssignment, type PhotoAssignment } from './usePhotoAssignment';
import { usePhotoBatchEdit, type PhotoBatchEdit } from './usePhotoBatchEdit';
import { usePhotoTiles, type PhotoTiles } from './usePhotoTiles';
import type { PhotoImportMode, PhotoWorkflowMode } from '../types/photo-import.types';

/** Austauschbare Abhängigkeiten von `usePhotoImport` (vor allem für Tests). */
export interface ImportDeps {
  reader?: PhotoFolderReaderService;
  batchSave?: PhotoBatchSaveService;
  thumbnails?: PhotoThumbnailService;
  render?: ImageRenderService;
  api?: PersonFotoApi;
  assignment?: PhotoAssignment;
  autoCrop?: ReturnType<typeof useAutoCrop>;
  tiles?: PhotoTiles;
  /**
   * Die Kennungen der gerade **sichtbaren** Zeilen der linken Liste.
   *
   * Als Funktion, nicht als Wert: Die Filterung ändert sich, während das
   * Composable lebt. Fehlt sie, trifft die Zuordnung die ganze Liste — das
   * alte Verhalten, das die Filterung übersah.
   */
  visibleIds?: () => readonly number[];
}

/** Reaktiver Ablaufzustand des Foto-Imports. */
export interface PhotoImportState {
  /** Übergeordneter Arbeitsmodus: Fotos importieren vs. vorhandene bearbeiten. */
  readonly workflowMode: Ref<PhotoWorkflowMode>;
  readonly mode: Ref<PhotoImportMode>;
  readonly folder: Ref<FolderContents | null>;
  readonly isBusy: Ref<boolean>;
  readonly previewProgress: Ref<number>;
  readonly saveProgress: Ref<number>;
  readonly errorMessage: Ref<string | null>;
}

/** Zustand und aufgelöste Abhängigkeiten, die sich die Teil-Composables teilen. */
export interface PhotoImportContext {
  readonly state: PhotoImportState;
  readonly reader: PhotoFolderReaderService;
  readonly batchSave: PhotoBatchSaveService;
  readonly thumbnails: PhotoThumbnailService;
  readonly api: PersonFotoApi;
  readonly assignment: PhotoAssignment;
  readonly tiles: PhotoTiles;
  readonly batch: PhotoBatchEdit;
  readonly staging: ReturnType<typeof usePhotoStagingStore>;
  readonly errors: ApiErrorMessageService;
  readonly visibleIds: (() => readonly number[]) | undefined;
}

/**
 * Löst die Abhängigkeiten des Foto-Imports auf und legt den gemeinsamen
 * reaktiven Ablaufzustand an.
 *
 * @param deps - austauschbare Abhängigkeiten; Fehlendes wird erzeugt
 * @returns der Kontext, auf dem die Teil-Composables arbeiten
 */
export function usePhotoImportContext(deps: ImportDeps): PhotoImportContext {
  const assignment = deps.assignment ?? usePhotoAssignment();
  const tiles = deps.tiles ?? usePhotoTiles({ render: deps.render });
  return {
    state: {
      workflowMode: ref<PhotoWorkflowMode>('import'),
      mode: ref<PhotoImportMode>('manual'),
      folder: ref<FolderContents | null>(null),
      isBusy: ref(false),
      previewProgress: ref(1),
      saveProgress: ref(1),
      errorMessage: ref<string | null>(null),
    },
    reader: deps.reader ?? new PhotoFolderReaderService(),
    batchSave: deps.batchSave ?? new PhotoBatchSaveService(),
    thumbnails: deps.thumbnails ?? new PhotoThumbnailService(),
    api: deps.api ?? personApi,
    assignment,
    tiles,
    batch: usePhotoBatchEdit({ tiles, rows: assignment.tiles, autoCrop: deps.autoCrop }),
    staging: usePhotoStagingStore(),
    errors: new ApiErrorMessageService(),
    visibleIds: deps.visibleIds,
  };
}
