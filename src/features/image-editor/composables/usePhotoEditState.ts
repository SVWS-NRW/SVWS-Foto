import { computed, shallowRef, type ComputedRef, type ShallowRef } from 'vue';
import { PhotoEditRulesService } from '../services/photo-edit-rules.service';
import { useEditHistory, type EditHistory } from './useEditHistory';
import { createPhotoEdit, type PhotoEdit } from '@/shared/types/photo-edit.types';

/** Rückgabe von {@link usePhotoEditState}. */
export interface PhotoEditState extends Pick<EditHistory, 'canUndo' | 'canRedo'> {
  readonly edit: ShallowRef<PhotoEdit>;
  /** `true`, sobald die Bearbeitung vom Zustand beim Öffnen abweicht. */
  readonly isDirty: ComputedRef<boolean>;
  /**
   * Bereitet den Editor für ein Bild vor.
   *
   * @param initial - zuvor gespeicherte Bearbeitung oder `null` für den Urzustand
   */
  open(initial: PhotoEdit | null): void;
  /**
   * Übernimmt eine Teiländerung — der einzige Weg, den Zustand zu ändern.
   *
   * @param patch - zu ändernde Felder
   * @param key - Art der Änderung; gleichartige Folgeänderungen bilden einen Undo-Schritt
   */
  apply(patch: Partial<PhotoEdit>, key: string): void;
  /** Setzt das Bild auf den Zustand beim Öffnen zurück. */
  resetAll(): void;
  /** Einen Bearbeitungsschritt zurück. */
  undo(): void;
  /** Einen Bearbeitungsschritt vor. */
  redo(): void;
}

/**
 * Die {@link PhotoEdit} als Single Source of Truth samt Historie und
 * Ausgangszustand. Jede Änderung geht durch {@link PhotoEditState.apply},
 * damit Wertebereiche und Historie an genau einer Stelle greifen.
 *
 * @param rules - Wertebereiche und Gleichheit
 */
export function usePhotoEditState(
  rules: PhotoEditRulesService = new PhotoEditRulesService()
): PhotoEditState {
  const history = useEditHistory();
  const edit = shallowRef<PhotoEdit>(createPhotoEdit());
  /** Zustand beim Öffnen — Bezug für „Bild zurücksetzen“ und `isDirty`. */
  let baseline: PhotoEdit = createPhotoEdit();

  function apply(patch: Partial<PhotoEdit>, key: string): void {
    const next = rules.sanitize({ ...edit.value, ...patch });
    if (rules.sameEdit(next, edit.value)) {
      return;
    }
    history.record(edit.value, key);
    edit.value = next;
  }

  /** Übernimmt den Zustand eines Historienschritts, falls es einen gab. */
  function restore(step: PhotoEdit | null): void {
    if (step !== null) {
      edit.value = step;
    }
  }

  return {
    edit,
    isDirty: computed(() => !rules.sameEdit(edit.value, baseline)),
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    open(initial: PhotoEdit | null): void {
      baseline = initial === null ? createPhotoEdit() : rules.sanitize(initial);
      edit.value = baseline;
      history.clear();
    },
    apply,
    resetAll: (): void => apply({ ...baseline }, 'reset'),
    undo: (): void => restore(history.undo(edit.value)),
    redo: (): void => restore(history.redo(edit.value)),
  };
}
