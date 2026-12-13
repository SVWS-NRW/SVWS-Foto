import type { SelectModifiers } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/** Wie ein Kachel-Klick die Auswahl verändert. */
export type SelectionAction = 'extend' | 'toggle' | 'single';

/** Was ein Doppelklick auf eine Kachel auslöst. */
export type TileActivation =
  | { readonly kind: 'openEditor' }
  | { readonly kind: 'unassign' }
  | { readonly kind: 'assign'; readonly idPerson: number }
  | { readonly kind: 'none' };

/** Ein Eintrag des Kachel-Kontextmenüs, ohne Beschriftung. */
export type TileMenuEntry =
  | {
      readonly action: 'edit' | 'resetEdit' | 'decouple' | 'recouple' | 'assign' | 'unassign';
      readonly disabled: boolean;
    }
  | { readonly action: 'separator' };

/** Der Zustand, von dem Doppelklick und Kontextmenü abhängen. */
export interface TileInteractionState {
  readonly isEditMode: boolean;
  readonly hasMultiSelection: boolean;
  readonly selectedPersonId: number | null;
}

/**
 * Die Regeln der Kachel-Bedienung: Klick, Doppelklick und Kontextmenü.
 *
 * Im Bearbeiten-Modus gehört jede Kachel fest zu ihrer Person — es gibt dort
 * nichts zuzuordnen, stattdessen das Entkoppeln (Löschen) des Fotos.
 */
export class PhotoTileInteractionService {
  /** Shift = Bereich, Strg/Cmd = einzeln umschalten, sonst Einzelauswahl. */
  selectionAction(modifiers: SelectModifiers): SelectionAction {
    if (modifiers.shift) {
      return 'extend';
    }
    return modifiers.toggle ? 'toggle' : 'single';
  }

  /** Nach einer Einzelauswahl pulsiert nur die Verknüpfung einer zugeordneten Kachel. */
  focusTargetAfterSelect(tile: PhotoTileViewModel | undefined): number | null {
    return tile?.status === 'assigned' && tile.assignedPersonId !== null ? tile.assignedPersonId : null;
  }

  /**
   * Doppelklick: zugeordnet → aufheben, sonst → der markierten Person zuweisen.
   * Im Bearbeiten-Modus öffnet er den Editor (Löschen per Doppelklick wäre
   * reichlich scharf); bei Mehrfachauswahl findet keine Zuordnung statt.
   */
  activation(tile: PhotoTileViewModel | undefined, state: TileInteractionState): TileActivation {
    if (state.isEditMode) {
      return { kind: 'openEditor' };
    }
    if (state.hasMultiSelection || tile === undefined) {
      return { kind: 'none' };
    }
    if (tile.status === 'assigned') {
      return { kind: 'unassign' };
    }
    return state.selectedPersonId === null
      ? { kind: 'none' }
      : { kind: 'assign', idPerson: state.selectedPersonId };
  }

  /** Rechtsklick INNERHALB einer Mehrfachauswahl lässt diese bestehen. */
  selectsOnContext(selectedTileIds: readonly string[], tileId: string): boolean {
    return !selectedTileIds.includes(tileId);
  }

  /**
   * Die Einträge des Kontextmenüs einer Kachel.
   *
   * @param tile - die Kachel unter dem Mauszeiger (falls noch vorhanden)
   * @param state - Modus und Auswahl
   */
  menuEntries(tile: PhotoTileViewModel | null, state: TileInteractionState): TileMenuEntry[] {
    const bearbeiten: TileMenuEntry[] = [
      { action: 'edit', disabled: false },
      { action: 'resetEdit', disabled: tile?.isEdited !== true },
    ];
    if (state.isEditMode) {
      const entkoppelt = tile?.markedForDeletion === true;
      return [
        ...bearbeiten,
        { action: 'separator' },
        { action: entkoppelt ? 'recouple' : 'decouple', disabled: false },
      ];
    }
    const zugeordnet = tile?.status === 'assigned';
    return [
      {
        action: 'assign',
        disabled: state.selectedPersonId === null || zugeordnet || state.hasMultiSelection,
      },
      { action: 'unassign', disabled: !zugeordnet },
      { action: 'separator' },
      ...bearbeiten,
    ];
  }

  /** Bei Mehrfachauswahl gilt ein Stapellauf nur den markierten Kacheln, sonst allen (`null`). */
  batchScope(hasMultiSelection: boolean, selectedTileIds: readonly string[]): string[] | null {
    return hasMultiSelection ? [...selectedTileIds] : null;
  }
}
