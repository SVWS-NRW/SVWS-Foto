import type { Ref } from 'vue';
import { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import { useAutoCrop } from '@/features/auto-crop/composables/useAutoCrop';
import { sharedFaceDetectionService } from '@/features/auto-crop/services/face-detection.provider';
import type { FaceDetectionService } from '@/features/auto-crop/services/face-detection.service';
import { PhotoBatchEditService, type BatchTileAccess } from '../services/photo-batch-edit.service';
import { PhotoUprightService } from '../services/photo-upright.service';
import type { PhotoBatchOptions, PhotoBatchResult } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

interface BatchDeps {
  /** Blob-/Bearbeitungs-Kern der geladenen Fotos. */
  readonly tiles: BatchTileAccess;
  /** Die Kacheln, über die der Lauf geht. */
  readonly rows: Ref<readonly PhotoTileViewModel[]>;
  readonly autoCrop?: ReturnType<typeof useAutoCrop> | undefined;
  readonly render?: ImageRenderService | undefined;
  readonly detector?: FaceDetectionService | undefined;
}

/** Rückgabe von {@link usePhotoBatchEdit}. */
export interface PhotoBatchEdit {
  /**
   * Führt den Stapellauf über die aktuellen Kacheln aus.
   *
   * @param options - was getan werden soll und auf welchen Kacheln
   * @param onProgress - Fortschritt 0..1
   * @returns Zählwerte je Ausgang und die Fehler je Datei
   */
  run(options: PhotoBatchOptions, onProgress?: (value: number) => void): Promise<PhotoBatchResult>;
}

/**
 * Stapelbearbeitung der geladenen Fotos (Aufrichten und/oder Auto-Zuschnitt).
 *
 * Verdrahtet nur die Abhängigkeiten; Ablauf und Reihenfolge der Schritte
 * stehen im {@link PhotoBatchEditService}.
 */
export function usePhotoBatchEdit(deps: BatchDeps): PhotoBatchEdit {
  const cropper = deps.autoCrop ?? useAutoCrop();
  const render = deps.render ?? new ImageRenderService();
  const detector = deps.detector ?? sharedFaceDetectionService();
  const service = new PhotoBatchEditService({
    tiles: deps.tiles,
    cropper,
    render,
    upright: new PhotoUprightService(render, detector),
  });
  return { run: (options, onProgress) => service.run(deps.rows.value, options, onProgress) };
}
