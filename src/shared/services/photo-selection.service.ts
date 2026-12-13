import type { PhotoStagingPatch, PhotoStagingState, PulseOrigin } from '@/shared/types/photo-staging.types';

/**
 * Auswahl-, Kopplungs- und Fokus-Regeln des geteilten Zuordnungs-Zustands.
 *
 * Rein wie der {@link PhotoStagingService}: Zustand hinein, Teilzustand
 * heraus. Im Bearbeiten-Modus gehört jede Kachel fest zu einer Person —
 * Kachel- und Zeilenauswahl werden dann gegenseitig mitgeführt.
 */
export class PhotoSelectionService {
  /** Die einzeln markierte Kachel — nur bei **genau einer** Auswahl, sonst `null`. */
  selectedTileId(selectedTileIds: readonly string[]): string | null {
    return selectedTileIds.length === 1 ? (selectedTileIds[0] ?? null) : null;
  }

  /**
   * Einzelauswahl (normaler Klick): ersetzt die Auswahl durch diese Kachel. Im
   * Bearbeiten-Modus wird die zugehörige Zeile mitmarkiert.
   */
  selectTile(state: Readonly<PhotoStagingState>, tileId: string | null): PhotoStagingPatch {
    const patch: PhotoStagingPatch = {
      selectedTileIds: tileId === null ? [] : [tileId],
      selectionAnchorId: tileId,
    };
    if (state.isEditMode) {
      const tile = tileId === null ? undefined : state.tiles.find((entry) => entry.id === tileId);
      patch.selectedPersonId = tile?.assignedPersonId ?? null;
    }
    return patch;
  }

  /** Strg/Cmd-Klick: schaltet eine einzelne Kachel in der Auswahl an/aus. */
  toggleTile(state: Readonly<PhotoStagingState>, tileId: string): PhotoStagingPatch {
    const selectedTileIds = state.selectedTileIds.includes(tileId)
      ? state.selectedTileIds.filter((id) => id !== tileId)
      : [...state.selectedTileIds, tileId];
    return { selectedTileIds, selectionAnchorId: tileId };
  }

  /**
   * Shift-Klick: wählt den zusammenhängenden Bereich vom Anker bis zur Kachel.
   * Ohne gültigen Anker wirkt er wie ein Einzelklick. Der Anker bleibt bewusst
   * erhalten (wie im Datei-Explorer).
   */
  extendSelectionTo(state: Readonly<PhotoStagingState>, tileId: string): PhotoStagingPatch {
    const order = state.tiles.map((tile) => tile.id);
    const from = state.selectionAnchorId === null ? -1 : order.indexOf(state.selectionAnchorId);
    const to = order.indexOf(tileId);
    if (from === -1 || to === -1) {
      return this.selectTile(state, tileId);
    }
    const [lo, hi] = from <= to ? [from, to] : [to, from];
    return { selectedTileIds: order.slice(lo, hi + 1) };
  }

  /** Markiert eine Person; im Bearbeiten-Modus wird ihre Kachel mitmarkiert. */
  selectPerson(state: Readonly<PhotoStagingState>, idPerson: number | null): PhotoStagingPatch {
    const patch: PhotoStagingPatch = { selectedPersonId: idPerson };
    if (state.isEditMode) {
      const tile =
        idPerson === null ? null : state.tiles.find((entry) => entry.assignedPersonId === idPerson);
      patch.selectedTileIds = tile ? [tile.id] : [];
      patch.selectionAnchorId = tile?.id ?? null;
    }
    return patch;
  }

  /**
   * Verwirft eine Markierung, deren Person nicht mehr in der Liste steht.
   *
   * Nach einem Filterwechsel ist die zuvor markierte Person oft nicht mehr
   * sichtbar. Bliebe die Markierung stehen, zeigte der Kopf weiter deren
   * gespeichertes Foto — zu einer Zeile, die es nicht mehr gibt. Das
   * Sprungziel der Gegenliste wird mit aufgeräumt.
   *
   * @returns die Änderung oder `null`, wenn nichts zu tun ist
   */
  keepVisibleSelection(
    state: Readonly<PhotoStagingState>,
    visibleIds: readonly number[]
  ): PhotoStagingPatch | null {
    if (state.selectedPersonId === null || visibleIds.includes(state.selectedPersonId)) {
      return null;
    }
    return { selectedPersonId: null, focusPersonId: null, focusOrigin: null };
  }

  /**
   * Ziel fürs Mitscrollen der Gegenseite (gilt in **jedem** Modus) und — außer
   * im Bearbeiten-Modus, in dem es keine manuelle Zuordnung gibt — der Puls.
   *
   * @returns die Änderung und ob ein Puls gestartet wurde
   */
  focusLink(
    state: Readonly<PhotoStagingState>,
    idPerson: number,
    origin: PulseOrigin
  ): { patch: PhotoStagingPatch; isPulsing: boolean } {
    const patch: PhotoStagingPatch = {
      focusPersonId: idPerson,
      focusOrigin: origin,
      focusTick: state.focusTick + 1,
    };
    if (state.isEditMode) {
      return { patch, isPulsing: false };
    }
    return { patch: { ...patch, pulsePersonId: idPerson, pulseOrigin: origin }, isPulsing: true };
  }
}
