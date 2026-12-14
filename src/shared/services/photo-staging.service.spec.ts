import { describe, it, expect } from 'vitest';
import { PhotoStagingService } from '@/shared/services/photo-staging.service';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { PhotoStagingState } from '@/shared/types/photo-staging.types';

function tile(
  id: string,
  assignedPersonId: number | null = null,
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

function state(overrides: Partial<PhotoStagingState> = {}): PhotoStagingState {
  return {
    tiles: [],
    selectedTileIds: [],
    selectionAnchorId: null,
    selectedPersonId: null,
    pulsePersonId: null,
    pulseOrigin: null,
    focusPersonId: null,
    focusOrigin: null,
    focusTick: 0,
    isEditMode: false,
    webcamTargetId: null,
    showEditedOnly: false,
    candidateIds: [],
    isListFromPhotos: false,
    ...overrides,
  };
}

const service = new PhotoStagingService();

describe('PhotoStagingService — Ableitungen', () => {
  const tiles = [
    tile('a.jpg', 1),
    tile('b.jpg'),
    tile('c.jpg', 3, { markedForDeletion: true, isEdited: true }),
  ];

  it('zeigt ohne Filter den ganzen Bestand (dieselbe Liste)', () => {
    expect(service.visibleTiles(tiles, false)).toBe(tiles);
  });

  it('zeigt mit Filter nur bearbeitete Kacheln', () => {
    expect(service.visibleTiles(tiles, true).map((t) => t.id)).toEqual(['c.jpg']);
  });

  it('sammelt die zugeordneten und die entkoppelten Personen', () => {
    expect([...service.assignedPersonIds(tiles)]).toEqual([1, 3]);
    expect([...service.decoupledPersonIds(tiles)]).toEqual([3]);
  });

  it('zählt nach Status', () => {
    expect(service.countByStatus(tiles, 'assigned')).toBe(2);
    expect(service.countByStatus(tiles, 'unassigned')).toBe(1);
  });

  it('findet die Kachel einer Person oder null', () => {
    expect(service.tileForPerson(tiles, 3)?.id).toBe('c.jpg');
    expect(service.tileForPerson(tiles, 99)).toBeNull();
  });
});

describe('PhotoStagingService — Änderungen', () => {
  it('verwirft beim Übernehmen neuer Kacheln Auswahl, Filter und Kandidaten', () => {
    const neu = [tile('n.jpg')];

    expect(service.withTiles(neu)).toEqual({
      tiles: neu,
      selectedTileIds: [],
      selectionAnchorId: null,
      showEditedOnly: false,
      candidateIds: [],
      isListFromPhotos: false,
    });
  });

  it('entfernt Kacheln samt Auswahl und Anker', () => {
    const s = state({
      tiles: [tile('a.jpg'), tile('b.jpg')],
      selectedTileIds: ['a.jpg', 'b.jpg'],
      selectionAnchorId: 'a.jpg',
    });

    const patch = service.withoutTiles(s, ['a.jpg']);

    expect(patch.tiles?.map((t) => t.id)).toEqual(['b.jpg']);
    expect(patch.selectedTileIds).toEqual(['b.jpg']);
    expect(patch.selectionAnchorId).toBeNull();
  });

  it('lässt einen nicht betroffenen Anker unangetastet', () => {
    const s = state({ tiles: [tile('a.jpg'), tile('b.jpg')], selectionAnchorId: 'b.jpg' });

    expect(service.withoutTiles(s, ['a.jpg'])).not.toHaveProperty('selectionAnchorId');
  });

  it('schaltet „Liste aus den Fotos“ ab, wenn keine Kandidaten bleiben', () => {
    expect(service.withCandidates([], true)).toEqual({ candidateIds: [], isListFromPhotos: false });
    expect(service.withCandidates([4, 5], true)).toEqual({ candidateIds: [4, 5], isListFromPhotos: true });
  });

  it('markiert eine bzw. alle Kacheln zum Entkoppeln', () => {
    const tiles = [tile('a.jpg', 1), tile('b.jpg', 2)];

    expect(service.markedForDeletion(tiles, 'b.jpg', true).map((t) => t.markedForDeletion)).toEqual([
      undefined,
      true,
    ]);
    expect(service.markedForDeletion(tiles, null, true).map((t) => t.markedForDeletion)).toEqual([
      true,
      true,
    ]);
  });

  it('setzt die Vorschau und lässt den Filter an, solange Bearbeitetes bleibt', () => {
    const s = state({
      tiles: [tile('a.jpg', null, { isEdited: true }), tile('b.jpg', null, { isEdited: true })],
      showEditedOnly: true,
    });

    const patch = service.withPreview(s, 'b.jpg', 'blob:neu', false);

    expect(patch.tiles?.[1]).toMatchObject({ previewUrl: 'blob:neu', isEdited: false });
    expect(patch.showEditedOnly).toBe(true);
  });

  it('schaltet den Filter ab, wenn die letzte Bearbeitung zurückgenommen wird', () => {
    const s = state({ tiles: [tile('a.jpg', null, { isEdited: true })], showEditedOnly: true });

    expect(service.withPreview(s, 'a.jpg', 'blob:alt', false).showEditedOnly).toBe(false);
  });
});
