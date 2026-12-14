import { usePersonListStore } from '@/stores/person-list.facade';
import { BatchSaveAbortedError } from '../services/batch-save-aborted.error';
import { PhotoSavePlanService } from '../services/photo-save-plan.service';
import type { PhotoImportContext } from './usePhotoImportContext';
import type { BatchSaveResult } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/** Sammel-Speichern des Foto-Imports (Teil von `usePhotoImport`). */
export interface PhotoImportSave {
  /**
   * Speichert alle zugeordneten Fotos gebündelt und pflegt den Fotostatus der
   * Personenliste nach. Geschriebene Kacheln verschwinden im Import-Modus aus
   * der Ansicht — auch dann, wenn der Server einen späteren Block ablehnt.
   *
   * @param targetSize - Länge der längeren Seite in Pixel
   * @returns das Ergebnis oder `null`, wenn das Speichern scheiterte
   */
  saveAll(targetSize: number): Promise<BatchSaveResult | null>;
}

const plan = new PhotoSavePlanService();

/**
 * Sammel-Speichern.
 *
 * @param ctx - gemeinsamer Kontext von `usePhotoImport`
 */
export function usePhotoImportSave(ctx: PhotoImportContext): PhotoImportSave {
  return { saveAll: (targetSize) => saveAll(ctx, targetSize) };
}

async function saveAll(ctx: PhotoImportContext, targetSize: number): Promise<BatchSaveResult | null> {
  const { state } = ctx;
  state.isBusy.value = true;
  state.saveProgress.value = 0;
  state.errorMessage.value = null;
  let saveable: readonly PhotoTileViewModel[] = [];
  try {
    const effective = await ctx.tiles.buildEffectiveFiles(targetSize);
    // Erst nach dem Warten bestimmen: Während des Aufbaus kann sich die
    // Zuordnung noch ändern, gespeichert wird der Stand unmittelbar davor.
    saveable = plan.saveableTiles(state.workflowMode.value, ctx.assignment.tiles.value);
    const result = await ctx.batchSave.saveAll(saveable, effective, targetSize, (value) => {
      state.saveProgress.value = value;
    });
    markSaved(saveable);
    removeWritten(ctx, plan.writtenTiles(saveable, result.errors));
    return result;
  } catch (cause: unknown) {
    state.errorMessage.value = describeFailure(ctx, saveable, cause);
    return null;
  } finally {
    state.isBusy.value = false;
    state.saveProgress.value = 1;
  }
}

/**
 * Formuliert die Fehlermeldung. Nach einem Abbruch werden die schon
 * gespeicherten Fotos behandelt wie nach vollem Erfolg — sonst schriebe ein
 * zweiter Versuch sie erneut.
 */
function describeFailure(
  ctx: PhotoImportContext,
  saveable: readonly PhotoTileViewModel[],
  cause: unknown
): string {
  if (!(cause instanceof BatchSaveAbortedError)) {
    return ctx.errors.toMessage(cause);
  }
  try {
    const saved = plan.savedBeforeAbort(saveable, cause.savedPersonIds);
    markSaved(saved);
    removeWritten(ctx, saved);
  } catch {
    // Das Aufräumen darf die eigentliche Fehlermeldung nicht ersetzen: Der
    // Benutzer muss erfahren, dass und warum der Server abgelehnt hat.
  }
  return cause.describeWith((reason) => ctx.errors.toMessage(reason));
}

/** Nimmt die geschriebenen Kacheln aus der Ansicht (nur im Import-Modus). */
function removeWritten(ctx: PhotoImportContext, written: readonly PhotoTileViewModel[]): void {
  if (!plan.removesWritten(ctx.state.workflowMode.value) || written.length === 0) {
    return;
  }
  // Erst die Objekt-URLs freigeben (die gehören usePhotoTiles), dann die
  // Kacheln aus dem geteilten Zustand nehmen.
  ctx.tiles.release(written.map((tile) => tile.fileName));
  ctx.staging.removeTiles(written.map((tile) => tile.id));
}

function markSaved(saved: readonly PhotoTileViewModel[]): void {
  // Erst HIER auflösen, nicht einmalig beim Aufbau: Sonst schreibt ein im
  // Lehrermodus gespeichertes Foto seinen Status in den Schüler-Store.
  const personList = usePersonListStore();
  for (const { id, hasFoto } of plan.fotoStatusChanges(saved)) {
    if (hasFoto) {
      personList.markHasFoto(id);
    } else {
      personList.markHasNoFoto(id);
    }
  }
}
