import { computed, shallowRef, type ComputedRef } from 'vue';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';
import {
  EditHistoryService,
  type EditHistoryState,
  type EditHistoryStep,
} from '../services/edit-history.service';

/** Höchstzahl gemerkter Schritte — {@link PhotoEdit} ist klein, aber nicht endlos. */
const HISTORY_LIMIT = 50;

/** Rückgabe von {@link useEditHistory}. */
export interface EditHistory {
  readonly canUndo: ComputedRef<boolean>;
  readonly canRedo: ComputedRef<boolean>;
  /**
   * Sichert den Zustand **vor** einer Änderung und verwirft den Redo-Zweig.
   *
   * @param previous - Zustand vor der Änderung
   * @param key - Art der Änderung (z. B. `crop`, `brightness`)
   */
  record(previous: PhotoEdit, key: string): void;
  /**
   * Einen Schritt zurück.
   *
   * @param current - aktueller Zustand; wandert in den Redo-Zweig
   * @returns der vorherige Zustand oder `null`, wenn es keinen gibt
   */
  undo(current: PhotoEdit): PhotoEdit | null;
  /**
   * Einen Schritt vor.
   *
   * @param current - aktueller Zustand; wandert in den Undo-Zweig
   * @returns der nächste Zustand oder `null`, wenn es keinen gibt
   */
  redo(current: PhotoEdit): PhotoEdit | null;
  /** Verwirft die gesamte Historie (neues Bild im Editor). */
  clear(): void;
}

/**
 * Undo/Redo über {@link PhotoEdit}-Zustände. Gespeichert werden **nur
 * Parameter**, nie Bilddaten — ein Schritt kostet ein paar Dutzend Byte.
 *
 * Aufeinanderfolgende Änderungen **derselben Art** (eine Reglerbewegung, ein
 * Ziehen des Zuschnitt-Rahmens) werden über den `key` zu einem Schritt
 * zusammengefasst. Sonst würde ein einziger Regler-Zug die Historie mit
 * Dutzenden Zwischenständen fluten. Die Regeln liegen im {@link EditHistoryService}.
 *
 * @param limit - Höchstzahl gemerkter Schritte
 */
export function useEditHistory(limit: number = HISTORY_LIMIT): EditHistory {
  const service = new EditHistoryService(limit);
  const state = shallowRef<EditHistoryState>(EditHistoryService.EMPTY);

  function step(result: EditHistoryStep): PhotoEdit | null {
    state.value = result.state;
    return result.edit;
  }

  return {
    canUndo: computed(() => state.value.past.length > 0),
    canRedo: computed(() => state.value.future.length > 0),
    record: (previous, key): void => {
      state.value = service.record(state.value, previous, key);
    },
    undo: (current) => step(service.undo(state.value, current)),
    redo: (current) => step(service.redo(state.value, current)),
    clear: (): void => {
      state.value = EditHistoryService.EMPTY;
    },
  };
}
