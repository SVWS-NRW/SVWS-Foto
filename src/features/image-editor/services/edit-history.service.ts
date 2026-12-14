import type { PhotoEdit } from '@/shared/types/photo-edit.types';

/** Ein Stand der Bearbeitungshistorie — unveränderlich, jeder Schritt erzeugt einen neuen. */
export interface EditHistoryState {
  readonly past: readonly PhotoEdit[];
  readonly future: readonly PhotoEdit[];
  /** Art der zuletzt aufgezeichneten Änderung — Grundlage des Zusammenfassens. */
  readonly lastKey: string | null;
}

/** Ergebnis eines Schritts zurück oder vor. */
export interface EditHistoryStep {
  readonly state: EditHistoryState;
  /** Der wiederhergestellte Zustand oder `null`, wenn es keinen gab (dann bleibt `state` gleich). */
  readonly edit: PhotoEdit | null;
}

/**
 * Regeln von Undo/Redo über {@link PhotoEdit}-Zustände — reine Rechnung auf
 * unveränderlichen Ständen.
 *
 * Aufeinanderfolgende Änderungen **derselben Art** (eine Reglerbewegung, ein
 * Ziehen des Zuschnitt-Rahmens) werden über den `key` zu einem Schritt
 * zusammengefasst.
 */
export class EditHistoryService {
  /** Die leere Historie. */
  static readonly EMPTY: EditHistoryState = { past: [], future: [], lastKey: null };

  /** @param limit - Höchstzahl gemerkter Schritte */
  constructor(private readonly limit: number) {}

  /**
   * Sichert den Zustand **vor** einer Änderung und verwirft den Redo-Zweig.
   *
   * @param state - bisherige Historie
   * @param previous - Zustand vor der Änderung
   * @param key - Art der Änderung (z. B. `crop`, `brightness`)
   */
  record(state: EditHistoryState, previous: PhotoEdit, key: string): EditHistoryState {
    if (key === state.lastKey) {
      return { ...state, future: [] };
    }
    return { past: [...state.past, previous].slice(-this.limit), future: [], lastKey: key };
  }

  /**
   * Einen Schritt zurück.
   *
   * @param state - bisherige Historie
   * @param current - aktueller Zustand; wandert in den Redo-Zweig
   */
  undo(state: EditHistoryState, current: PhotoEdit): EditHistoryStep {
    const previous = state.past.at(-1);
    if (previous === undefined) {
      return { state, edit: null };
    }
    return {
      state: { past: state.past.slice(0, -1), future: [...state.future, current], lastKey: null },
      edit: previous,
    };
  }

  /**
   * Einen Schritt vor.
   *
   * @param state - bisherige Historie
   * @param current - aktueller Zustand; wandert in den Undo-Zweig
   */
  redo(state: EditHistoryState, current: PhotoEdit): EditHistoryStep {
    const next = state.future.at(-1);
    if (next === undefined) {
      return { state, edit: null };
    }
    return {
      state: { past: [...state.past, current], future: state.future.slice(0, -1), lastKey: null },
      edit: next,
    };
  }
}
