import type { PersonEintrag } from '@/shared/types/domain.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/**
 * Manuelle Zuordnung von Foto-Kacheln zu Personen — Zuweisen, Aufheben und
 * die 1:1-Regel (ein Foto je Person).
 *
 * Liegt in `shared/`, weil der geteilte Zuordnungs-Store sie braucht und Stores
 * nichts aus `features/` importieren. Die automatischen Strategien
 * (`PhotoMatchingService` im Foto-Import) bauen auf {@link markAssigned} auf.
 */
export class PhotoAssignmentService {
  /**
   * Weist eine Kachel manuell einer Person zu und erzwingt die 1:1-Regel:
   * Ist der Person bereits eine andere Kachel zugeordnet, wird deren
   * Zuordnung aufgehoben (das neue Foto ersetzt das alte).
   *
   * @param tiles - aktuelle Kacheln
   * @param tileId - zuzuordnende Kachel
   * @param person - Zielperson
   * @returns neue Kachel-Liste
   */
  assignManually(
    tiles: readonly PhotoTileViewModel[],
    tileId: string,
    person: PersonEintrag
  ): PhotoTileViewModel[] {
    return tiles.map((tile) => {
      if (tile.id === tileId) {
        return this.markAssigned(tile, person);
      }
      // Bisherige Zuordnung derselben Person lösen (nur ein Foto pro Person).
      if (tile.assignedPersonId === person.id) {
        return this.markUnassigned(tile);
      }
      return tile;
    });
  }

  /** Macht eine bestehende Zuordnung rückgängig (Menüpunkt „Zuweisung aufheben“). */
  unassign(tiles: readonly PhotoTileViewModel[], tileId: string): PhotoTileViewModel[] {
    return tiles.map((tile) => (tile.id === tileId ? this.markUnassigned(tile) : tile));
  }

  /** Hebt alle Zuordnungen auf („Alle Zuordnungen aufheben“). */
  unassignAll(tiles: readonly PhotoTileViewModel[]): PhotoTileViewModel[] {
    return tiles.map((tile) => (tile.status === 'assigned' ? this.markUnassigned(tile) : tile));
  }

  /**
   * Kennzeichnet eine einzelne Kachel als der Person zugeordnet.
   *
   * @returns die Kachel mit Status `assigned` und Anzeigename `Nachname, Vorname`
   */
  markAssigned(tile: PhotoTileViewModel, person: PersonEintrag): PhotoTileViewModel {
    return {
      ...tile,
      status: 'assigned',
      assignedPersonId: person.id,
      displayName: `${person.nachname}, ${person.vorname}`,
    };
  }

  private markUnassigned(tile: PhotoTileViewModel): PhotoTileViewModel {
    return { ...tile, status: 'unassigned', assignedPersonId: null, displayName: tile.fileName };
  }
}
