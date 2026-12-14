import type { PhotoTileStatus, PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { PhotoStagingPatch, PhotoStagingState } from '@/shared/types/photo-staging.types';

/** Eine Kachel, deren Zuordnung feststeht. */
type AssignedTile = PhotoTileViewModel & { assignedPersonId: number };

/**
 * Berechnungen auf dem Kachelbestand des geteilten Zuordnungs-Zustands.
 *
 * Rein: Jede Methode bekommt den Zustand (oder einen Teil davon) und liefert
 * den neuen Teilzustand — der Store übernimmt ihn nur noch. Die Auswahl-Logik
 * liegt im {@link PhotoSelectionService}.
 */
export class PhotoStagingService {
  /**
   * Die Kacheln, die die Ansicht zeigen soll.
   *
   * Bewusst getrennt vom Bestand: Zähler, Auswahl, Zuordnung und Speichern
   * arbeiten weiter auf **allen** Kacheln. Wäre der Filter dort wirksam, fiele
   * beim Einschalten die Zahl der geladenen Fotos in sich zusammen und ein
   * Sammel-Speichern übersähe alles Ausgeblendete.
   */
  visibleTiles(tiles: readonly PhotoTileViewModel[], editedOnly: boolean): readonly PhotoTileViewModel[] {
    return editedOnly ? tiles.filter((tile) => tile.isEdited) : tiles;
  }

  /** Kennungen der Personen, denen eine Kachel zugeordnet ist. */
  assignedPersonIds(tiles: readonly PhotoTileViewModel[]): ReadonlySet<number> {
    return new Set(tiles.filter(isAssignedTile).map((tile) => tile.assignedPersonId));
  }

  /** Kennungen der Personen, deren Foto zum Entkoppeln (Löschen) markiert ist. */
  decoupledPersonIds(tiles: readonly PhotoTileViewModel[]): ReadonlySet<number> {
    return new Set(
      tiles
        .filter(isAssignedTile)
        .filter((tile) => tile.markedForDeletion === true)
        .map((tile) => tile.assignedPersonId)
    );
  }

  /** Anzahl der Kacheln mit dem gegebenen Status. */
  countByStatus(tiles: readonly PhotoTileViewModel[], status: PhotoTileStatus): number {
    return tiles.filter((tile) => tile.status === status).length;
  }

  /** Die einer Person zugeordnete Kachel oder `null`. */
  tileForPerson(tiles: readonly PhotoTileViewModel[], idPerson: number): PhotoTileViewModel | null {
    return tiles.find((tile) => tile.assignedPersonId === idPerson) ?? null;
  }

  /**
   * Neu eingelesene Kacheln: Die bisherige Auswahl entfällt. Neue Kacheln sind
   * unbearbeitet — bliebe der Filter „nur bearbeitete“ an, wäre die Ansicht
   * ohne ersichtlichen Grund leer. Die Kandidaten gehören zu den alten
   * Kacheln; der Trockenlauf der Zuordnung füllt sie gleich neu.
   */
  withTiles(tiles: PhotoTileViewModel[]): PhotoStagingPatch {
    return {
      tiles,
      selectedTileIds: [],
      selectionAnchorId: null,
      showEditedOnly: false,
      ...this.withCandidates([], false),
    };
  }

  /**
   * Entfernt Kacheln samt ihrer Auswahl und eines betroffenen Ankers.
   *
   * @param state - aktueller Zustand
   * @param ids - Kennungen der zu entfernenden Kacheln
   */
  withoutTiles(state: Readonly<PhotoStagingState>, ids: readonly string[]): PhotoStagingPatch {
    const entfernt = new Set(ids);
    const patch: PhotoStagingPatch = {
      tiles: state.tiles.filter((tile) => !entfernt.has(tile.id)),
      selectedTileIds: state.selectedTileIds.filter((id) => !entfernt.has(id)),
    };
    if (state.selectionAnchorId !== null && entfernt.has(state.selectionAnchorId)) {
      patch.selectionAnchorId = null;
    }
    return patch;
  }

  /**
   * Übernimmt die Kandidaten des Zuordnungs-Trockenlaufs. Bleibt nichts übrig,
   * fällt der Schalter „Liste aus den Fotos“ mit — sonst stünde man vor einer
   * leeren Liste ohne ersichtlichen Grund.
   */
  withCandidates(ids: readonly number[], isListFromPhotos: boolean): PhotoStagingPatch {
    const candidateIds = [...ids];
    return { candidateIds, isListFromPhotos: candidateIds.length === 0 ? false : isListFromPhotos };
  }

  /**
   * Markiert eine Kachel (oder mit `tileId = null` alle) zum Entkoppeln bzw.
   * hebt die Markierung auf.
   */
  markedForDeletion(
    tiles: readonly PhotoTileViewModel[],
    tileId: string | null,
    value: boolean
  ): PhotoTileViewModel[] {
    return tiles.map((tile) =>
      tileId === null || tile.id === tileId ? { ...tile, markedForDeletion: value } : tile
    );
  }

  /**
   * Setzt Vorschau-URL und Bearbeitungs-Kennzeichen einer Kachel.
   *
   * Sackgasse vermeiden: Wird die letzte Bearbeitung zurückgenommen, wäre das
   * Raster leer UND der Schalter mangels bearbeiteter Fotos gesperrt — er
   * fällt deshalb mit.
   */
  withPreview(
    state: Readonly<PhotoStagingState>,
    tileId: string,
    previewUrl: string,
    isEdited: boolean
  ): PhotoStagingPatch {
    const tiles = state.tiles.map((tile) => (tile.id === tileId ? { ...tile, previewUrl, isEdited } : tile));
    const hasEdited = tiles.some((tile) => tile.isEdited);
    return { tiles, showEditedOnly: hasEdited ? state.showEditedOnly : false };
  }
}

function isAssignedTile(tile: PhotoTileViewModel): tile is AssignedTile {
  return tile.assignedPersonId !== null;
}
