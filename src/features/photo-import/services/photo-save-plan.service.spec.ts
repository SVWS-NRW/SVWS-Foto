import { describe, it, expect } from 'vitest';
import { PhotoSavePlanService } from './photo-save-plan.service';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

function tile(
  id: string,
  assignedPersonId: number | null,
  extra: Partial<PhotoTileViewModel> = {}
): PhotoTileViewModel {
  return {
    id,
    fileName: id,
    fileNameWithoutExtension: id.replace(/\.jpg$/, ''),
    previewUrl: 'blob:x',
    displayName: id,
    status: assignedPersonId === null ? 'unassigned' : 'assigned',
    assignedPersonId,
    isEdited: false,
    ...extra,
  };
}

const plan = new PhotoSavePlanService();
const tiles = [
  tile('a.jpg', 1, { isEdited: true }),
  tile('b.jpg', 2, { markedForDeletion: true }),
  tile('c.jpg', 3),
  tile('d.jpg', null),
];

describe('PhotoSavePlanService', () => {
  it('zählt bearbeitete und entkoppelte Fotos', () => {
    expect(plan.editedCount(tiles)).toBe(1);
    expect(plan.decoupledCount(tiles)).toBe(1);
  });

  it('speichert im Bearbeiten-Modus nur Verändertes, im Import-Modus alles', () => {
    expect(plan.saveableTiles('edit', tiles).map((t) => t.id)).toEqual(['a.jpg', 'b.jpg']);
    expect(plan.saveableTiles('import', tiles)).toBe(tiles);
  });

  it('zählt nur zugeordnete, nicht beanstandete Kacheln als geschrieben', () => {
    const errors = new Map([['b.jpg', 'Mehrere Fotos …']]);

    expect(plan.writtenTiles(tiles, errors).map((t) => t.id)).toEqual(['a.jpg', 'c.jpg']);
  });

  it('findet die vor einem Abbruch geschriebenen Kacheln über die Personen', () => {
    expect(plan.savedBeforeAbort(tiles, [3, 1]).map((t) => t.id)).toEqual(['a.jpg', 'c.jpg']);
    expect(plan.savedBeforeAbort(tiles, [])).toEqual([]);
  });

  it('entfernt geschriebene Kacheln nur im Import-Modus', () => {
    expect(plan.removesWritten('import')).toBe(true);
    expect(plan.removesWritten('edit')).toBe(false);
  });

  it('leitet den Fotostatus ab: entkoppelt heißt kein Foto', () => {
    expect(plan.fotoStatusChanges(tiles)).toEqual([
      { id: 1, hasFoto: true },
      { id: 2, hasFoto: false },
      { id: 3, hasFoto: true },
    ]);
  });
});
