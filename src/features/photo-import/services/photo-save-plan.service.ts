import type { PhotoWorkflowMode } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/** Eine Kachel, deren Zuordnung feststeht. */
type AssignedTile = PhotoTileViewModel & { readonly assignedPersonId: number };

/** Neuer Fotostatus einer Person nach dem Speichern. */
export interface FotoStatusAenderung {
  readonly id: number;
  /** `false` für ein entkoppeltes (gelöschtes) Foto. */
  readonly hasFoto: boolean;
}

/**
 * Entscheidet, was beim Sammel-Speichern geschrieben wird und was danach mit
 * den Kacheln und dem Fotostatus der Personenliste geschieht.
 */
export class PhotoSavePlanService {
  /** Anzahl im Editor veränderter Fotos. */
  editedCount(tiles: readonly PhotoTileViewModel[]): number {
    return tiles.filter((tile) => tile.isEdited).length;
  }

  /** Anzahl zum Entkoppeln (Löschen) markierter Fotos. */
  decoupledCount(tiles: readonly PhotoTileViewModel[]): number {
    return tiles.filter((tile) => tile.markedForDeletion === true).length;
  }

  /**
   * Die zu speichernden Kacheln. Im Bearbeiten-Modus nur die tatsächlich
   * veränderten (bearbeitet oder entkoppelt) — sonst würden alle geladenen
   * Fotos unnötig neu hochgeladen.
   */
  saveableTiles(
    workflowMode: PhotoWorkflowMode,
    tiles: readonly PhotoTileViewModel[]
  ): readonly PhotoTileViewModel[] {
    return workflowMode === 'edit'
      ? tiles.filter((tile) => tile.isEdited || tile.markedForDeletion === true)
      : tiles;
  }

  /**
   * Die geschriebenen Kacheln eines vollständigen Laufs: zugeordnet und vom
   * Dienst nicht beanstandet (`errors`) — dort ist nichts geschrieben worden.
   */
  writtenTiles(saveable: readonly PhotoTileViewModel[], errors: ReadonlyMap<string, string>): AssignedTile[] {
    return saveable.filter(isAssignedTile).filter((tile) => !errors.has(tile.fileName));
  }

  /**
   * Die Kacheln, die vor einem Abbruch schon geschrieben wurden.
   *
   * @param saveable - die zum Speichern übergebenen Kacheln
   * @param savedPersonIds - Personen, deren Block der Server angenommen hat
   */
  savedBeforeAbort(
    saveable: readonly PhotoTileViewModel[],
    savedPersonIds: readonly number[]
  ): AssignedTile[] {
    const gespeichert = new Set(savedPersonIds);
    return saveable.filter(isAssignedTile).filter((tile) => gespeichert.has(tile.assignedPersonId));
  }

  /**
   * Ob geschriebene Kacheln aus der Ansicht verschwinden. Nur im
   * **Import**-Modus: Dort bleibt danach genau das Offene stehen. Im
   * Bearbeiten-Modus gehört jede Kachel fest zu ihrer Person; sie zu
   * entfernen würde die geladene Auswahl zerpflücken.
   */
  removesWritten(workflowMode: PhotoWorkflowMode): boolean {
    return workflowMode === 'import';
  }

  /** Der neue Fotostatus je zugeordneter Kachel: entkoppelt → kein Foto, sonst → Foto. */
  fotoStatusChanges(saved: readonly PhotoTileViewModel[]): FotoStatusAenderung[] {
    return saved
      .filter(isAssignedTile)
      .map((tile) => ({ id: tile.assignedPersonId, hasFoto: tile.markedForDeletion !== true }));
  }
}

function isAssignedTile(tile: PhotoTileViewModel): tile is AssignedTile {
  return tile.status === 'assigned' && tile.assignedPersonId !== null;
}
