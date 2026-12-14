import { personApi } from '@/shared/api/person-api.provider';
import type { PersonFotoApi, PersonFotoPatch } from '@/shared/api/person-foto-api';
import { ImageScalingService } from '@/shared/services/image-scaling.service';
import { BatchSaveAbortedError } from './batch-save-aborted.error';
import type { BatchSaveResult } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { PhotoFile } from '@/shared/types/photo-file.types';

/** Eine Kachel, deren Zuordnung feststeht — `assignedPersonId` ist garantiert gesetzt. */
type AssignedTile = PhotoTileViewModel & { readonly assignedPersonId: number };

/** Type-Guard: trennt zugeordnete von unzugeordneten Kacheln ohne Cast. */
function isAssignedTile(tile: PhotoTileViewModel): tile is AssignedTile {
  return tile.status === 'assigned' && tile.assignedPersonId !== null;
}

/**
 * Setzt das "In Datenbank übertragen" um: skaliert alle zugeordneten Fotos auf
 * die Zielgröße und schreibt sie gebündelt per Batch-PATCH.
 *
 * Nicht zugeordnete Kacheln werden übersprungen; Kacheln, die auf denselben
 * Schüler zeigen, gelten als Konflikt und werden nicht gespeichert.
 */
export class PhotoBatchSaveService {
  constructor(
    private readonly api: PersonFotoApi = personApi,
    private readonly scaling: ImageScalingService = new ImageScalingService()
  ) {}

  /**
   * Baut die Patch-Nutzlast aus den zugeordneten Kacheln.
   *
   * @param tiles - alle Kacheln der Kachelansicht
   * @param files - Rohdaten je Dateiname
   * @param targetSize - Länge der längeren Seite in Pixel
   * @returns Patches und je Kachel den Grund, warum sie ausgelassen wurde
   */
  async buildPatches(
    tiles: readonly PhotoTileViewModel[],
    files: ReadonlyMap<string, PhotoFile>,
    targetSize: number
  ): Promise<{ patches: PersonFotoPatch[]; errors: Map<string, string> }> {
    const errors = new Map<string, string>();
    const patches: PersonFotoPatch[] = [];

    for (const tile of this.findSaveableTiles(tiles, errors)) {
      // Entkoppeln: Foto löschen (foto = null) — kein Bild nötig.
      if (tile.markedForDeletion === true) {
        patches.push({ id: tile.assignedPersonId, foto: null });
        continue;
      }
      const file = files.get(tile.fileName);
      if (file === undefined) {
        errors.set(tile.fileName, 'Die Bilddatei wurde nicht mehr gefunden.');
        continue;
      }
      try {
        const foto = await this.scaling.scaleToBase64(file.blob, targetSize);
        patches.push({ id: tile.assignedPersonId, foto });
      } catch {
        errors.set(tile.fileName, 'Das Bild konnte nicht gelesen oder skaliert werden.');
      }
    }
    return { patches, errors };
  }

  /**
   * Speichert alle zugeordneten Fotos in Blöcken der Größe, die der
   * Personenkreis zulässt ({@link PersonFotoApi.chunkSize}) — bei Lehrkräften
   * ist das genau eines je Aufruf.
   *
   * @param tiles - alle Kacheln der Kachelansicht
   * @param files - Rohdaten je Dateiname
   * @param targetSize - Länge der längeren Seite in Pixel
   * @param onProgress - optionaler Fortschritts-Callback (0..1)
   * @returns Anzahl gespeicherter Fotos und die Fehler je Datei
   * @throws {@link BatchSaveAbortedError} wenn ein Block abgelehnt wird, nachdem
   *   schon Blöcke gespeichert wurden (bricht beim ersten abgelehnten Block ab);
   *   lehnt der Server gleich den ersten Block ab, kommt dessen Fehler unverändert
   */
  async saveAll(
    tiles: readonly PhotoTileViewModel[],
    files: ReadonlyMap<string, PhotoFile>,
    targetSize: number,
    onProgress?: (progress: number) => void
  ): Promise<BatchSaveResult> {
    const { patches, errors } = await this.buildPatches(tiles, files, targetSize);
    const chunks = this.toChunks(patches, this.api.chunkSize);

    const savedPersonIds: number[] = [];
    for (const [index, chunk] of chunks.entries()) {
      try {
        await this.api.patchFotosBatch(chunk);
      } catch (cause: unknown) {
        // Kein Block vorher gespeichert: nichts zu berichten, der Fehler genügt.
        throw savedPersonIds.length === 0
          ? cause
          : new BatchSaveAbortedError(savedPersonIds.length, cause, savedPersonIds);
      }
      savedPersonIds.push(...chunk.map((patch) => patch.id));
      onProgress?.((index + 1) / chunks.length);
    }
    return { saved: patches.length, errors };
  }

  /** Zerlegt die Patches in Blöcke fester Größe. */
  toChunks(patches: readonly PersonFotoPatch[], size: number): PersonFotoPatch[][] {
    const chunks: PersonFotoPatch[][] = [];
    for (let start = 0; start < patches.length; start += size) {
      chunks.push(patches.slice(start, start + size));
    }
    return chunks;
  }

  /**
   * Wählt die zugeordneten Kacheln aus und verwirft Konflikte, bei denen
   * mehrere Fotos denselben Schüler treffen würden.
   */
  private findSaveableTiles(
    tiles: readonly PhotoTileViewModel[],
    errors: Map<string, string>
  ): AssignedTile[] {
    const zugeordnet = tiles.filter(isAssignedTile);
    const mehrfach = this.findDuplicateAssignments(zugeordnet);

    return zugeordnet.filter((tile) => {
      if (mehrfach.has(tile.assignedPersonId)) {
        errors.set(tile.fileName, 'Mehrere Fotos sind demselben Schüler zugeordnet.');
        return false;
      }
      return true;
    });
  }

  private findDuplicateAssignments(tiles: readonly AssignedTile[]): Set<number> {
    const gesehen = new Set<number>();
    const mehrfach = new Set<number>();
    for (const tile of tiles) {
      if (gesehen.has(tile.assignedPersonId)) {
        mehrfach.add(tile.assignedPersonId);
      }
      gesehen.add(tile.assignedPersonId);
    }
    return mehrfach;
  }
}
