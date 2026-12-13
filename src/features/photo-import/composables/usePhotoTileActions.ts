import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { PhotoTileInteractionService } from '../services/photo-tile-interaction.service';
import type { SelectModifiers } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/** Klick und Doppelklick auf Kacheln. */
export interface PhotoTileActions {
  /**
   * Klick: Shift = Bereich, Strg/Cmd = einzeln umschalten, sonst
   * Einzelauswahl. Nur bei einfacher Einzelauswahl einer zugeordneten Kachel
   * pulsiert die Verknüpfung.
   */
  select(tileId: string, modifiers: SelectModifiers): void;
  /** Doppelklick: zuordnen bzw. aufheben; im Bearbeiten-Modus den Editor öffnen. */
  activate(tileId: string): void;
}

const interaction = new PhotoTileInteractionService();

/**
 * Setzt Klicks auf Kacheln in Änderungen des geteilten Zustands um.
 *
 * @param openEditor - öffnet den Foto-Editor für eine Kachel
 */
export function usePhotoTileActions(openEditor: (tileId: string) => void): PhotoTileActions {
  const staging = usePhotoStagingStore();
  const findTile = (tileId: string): PhotoTileViewModel | undefined =>
    staging.tiles.find((entry) => entry.id === tileId);

  function select(tileId: string, modifiers: SelectModifiers): void {
    const action = interaction.selectionAction(modifiers);
    if (action === 'extend') {
      staging.extendSelectionTo(tileId);
    } else if (action === 'toggle') {
      staging.toggleTileSelection(tileId);
    } else {
      staging.selectTile(tileId);
      const target = interaction.focusTargetAfterSelect(findTile(tileId));
      if (target !== null) {
        staging.focusLink(target, 'tile');
      }
    }
  }

  function activate(tileId: string): void {
    const { isEditMode, hasMultiSelection, selectedPersonId } = staging;
    const activation = interaction.activation(findTile(tileId), {
      isEditMode,
      hasMultiSelection,
      selectedPersonId,
    });
    if (activation.kind === 'openEditor') {
      openEditor(tileId);
    } else if (activation.kind === 'unassign') {
      staging.unassignTile(tileId);
    } else if (activation.kind === 'assign') {
      staging.assign(tileId, activation.idPerson);
      staging.clearSelection();
    }
  }

  return { select, activate };
}
