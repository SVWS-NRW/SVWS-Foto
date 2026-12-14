import { computed, type ComputedRef } from 'vue';
import { ImageError } from '@/shared/services/image-error.service';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';
import { PhotoSavePlanService } from '../services/photo-save-plan.service';
import type { PhotoImportContext } from './usePhotoImportContext';
import type { PhotoBatchOptions, PhotoBatchResult } from '../types/photo-import.types';

/** Bearbeitung und Bearbeitungs-Zähler des Foto-Imports (Teil von `usePhotoImport`). */
export interface PhotoImportEditing {
  /** Anzahl im Bearbeiten-Modus tatsächlich veränderter Fotos (steuert Speichern). */
  readonly editedCount: ComputedRef<number>;
  /** Anzahl zum Entkoppeln (Löschen) markierter Fotos. */
  readonly decoupledCount: ComputedRef<number>;
  /** Zu speichernde Änderungen im Bearbeiten-Modus (bearbeitet + entkoppelt). */
  readonly pendingEditCount: ComputedRef<number>;
  /**
   * Führt einen Stapellauf über die geladenen Fotos aus (Aufrichten und/oder
   * Auto-Zuschnitt); Fotos ohne erkennbares Gesicht bleiben im Zuschnitt
   * unverändert.
   *
   * @param options - was getan werden soll und auf welchen Kacheln
   * @param onProgress - Fortschritt 0..1
   */
  runBatch(options: PhotoBatchOptions, onProgress?: (value: number) => void): Promise<PhotoBatchResult>;
  /**
   * Übernimmt eine Bearbeitung aus dem Editor und macht ein gescheitertes
   * Rendern sichtbar, statt es in eine unbehandelte Zusage laufen zu lassen.
   *
   * @param fileName - Kachel, deren Bearbeitung gesetzt wird
   * @param edit - nicht-destruktive Bearbeitungsparameter
   */
  applyEdit(fileName: string, edit: PhotoEdit): Promise<void>;
}

const plan = new PhotoSavePlanService();

/**
 * Bearbeitung der geladenen Fotos.
 *
 * @param ctx - gemeinsamer Kontext von `usePhotoImport`
 */
export function usePhotoImportEditing(ctx: PhotoImportContext): PhotoImportEditing {
  const editedCount = computed(() => plan.editedCount(ctx.assignment.tiles.value));
  const decoupledCount = computed(() => plan.decoupledCount(ctx.assignment.tiles.value));
  return {
    editedCount,
    decoupledCount,
    pendingEditCount: computed(() => editedCount.value + decoupledCount.value),
    runBatch: (options, onProgress) => runBatch(ctx, options, onProgress),
    applyEdit: (fileName, edit) => applyEdit(ctx, fileName, edit),
  };
}

async function runBatch(
  ctx: PhotoImportContext,
  options: PhotoBatchOptions,
  onProgress?: (value: number) => void
): Promise<PhotoBatchResult> {
  ctx.state.isBusy.value = true;
  try {
    return await ctx.batch.run(options, onProgress);
  } finally {
    ctx.state.isBusy.value = false;
  }
}

async function applyEdit(ctx: PhotoImportContext, fileName: string, edit: PhotoEdit): Promise<void> {
  ctx.state.errorMessage.value = null;
  try {
    await ctx.tiles.applyEdit(fileName, edit);
  } catch (cause: unknown) {
    const failure = ImageError.from(cause, 'encode');
    console.error('Die Bearbeitung konnte nicht angewendet werden:', failure.cause ?? failure);
    ctx.state.errorMessage.value = failure.message;
  }
}
