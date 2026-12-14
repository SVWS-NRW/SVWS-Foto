import { describe, it, expect } from 'vitest';
import { PhotoSelectionService } from '@/shared/services/photo-selection.service';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { PhotoStagingState } from '@/shared/types/photo-staging.types';

function tile(id: string, assignedPersonId: number | null = null): PhotoTileViewModel {
  return {
    id,
    fileName: id,
    fileNameWithoutExtension: id.replace(/\.jpg$/, ''),
    previewUrl: 'blob:x',
    displayName: id,
    status: assignedPersonId === null ? 'unassigned' : 'assigned',
    assignedPersonId,
    isEdited: false,
  };
}

function state(overrides: Partial<PhotoStagingState> = {}): PhotoStagingState {
  return {
    tiles: [tile('a.jpg', 1), tile('b.jpg', 2), tile('c.jpg', 3)],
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

const service = new PhotoSelectionService();

describe('PhotoSelectionService — Kachelauswahl', () => {
  it('liefert die einzelne Kachel nur bei genau einer Auswahl', () => {
    expect(service.selectedTileId(['a.jpg'])).toBe('a.jpg');
    expect(service.selectedTileId([])).toBeNull();
    expect(service.selectedTileId(['a.jpg', 'b.jpg'])).toBeNull();
  });

  it('ersetzt die Auswahl beim Einzelklick und setzt den Anker', () => {
    expect(service.selectTile(state({ selectedTileIds: ['c.jpg'] }), 'a.jpg')).toEqual({
      selectedTileIds: ['a.jpg'],
      selectionAnchorId: 'a.jpg',
    });
  });

  it('markiert im Bearbeiten-Modus die zugehörige Person mit', () => {
    expect(service.selectTile(state({ isEditMode: true }), 'b.jpg').selectedPersonId).toBe(2);
    expect(service.selectTile(state({ isEditMode: true }), null).selectedPersonId).toBeNull();
  });

  it('schaltet eine Kachel per Strg-Klick an und wieder aus', () => {
    const an = service.toggleTile(state({ selectedTileIds: ['a.jpg'] }), 'b.jpg');
    const aus = service.toggleTile(state({ selectedTileIds: ['a.jpg', 'b.jpg'] }), 'b.jpg');

    expect(an).toEqual({ selectedTileIds: ['a.jpg', 'b.jpg'], selectionAnchorId: 'b.jpg' });
    expect(aus.selectedTileIds).toEqual(['a.jpg']);
  });

  it('wählt per Shift-Klick den Bereich — auch rückwärts — und behält den Anker', () => {
    expect(service.extendSelectionTo(state({ selectionAnchorId: 'c.jpg' }), 'a.jpg')).toEqual({
      selectedTileIds: ['a.jpg', 'b.jpg', 'c.jpg'],
    });
  });

  it('wirkt ohne Anker wie ein Einzelklick', () => {
    expect(service.extendSelectionTo(state(), 'b.jpg')).toEqual({
      selectedTileIds: ['b.jpg'],
      selectionAnchorId: 'b.jpg',
    });
  });
});

describe('PhotoSelectionService — Personenauswahl und Fokus', () => {
  it('markiert im Bearbeiten-Modus die Kachel der Person mit', () => {
    expect(service.selectPerson(state({ isEditMode: true }), 3)).toEqual({
      selectedPersonId: 3,
      selectedTileIds: ['c.jpg'],
      selectionAnchorId: 'c.jpg',
    });
    expect(service.selectPerson(state({ isEditMode: true }), 99).selectedTileIds).toEqual([]);
  });

  it('lässt die Kachelauswahl außerhalb des Bearbeiten-Modus unberührt', () => {
    expect(service.selectPerson(state(), 3)).toEqual({ selectedPersonId: 3 });
  });

  it('verwirft eine unsichtbar gewordene Markierung samt Sprungziel', () => {
    expect(service.keepVisibleSelection(state({ selectedPersonId: 7 }), [1, 2])).toEqual({
      selectedPersonId: null,
      focusPersonId: null,
      focusOrigin: null,
    });
    expect(service.keepVisibleSelection(state({ selectedPersonId: 2 }), [1, 2])).toBeNull();
    expect(service.keepVisibleSelection(state(), [1, 2])).toBeNull();
  });

  it('setzt Sprungziel und Puls und zählt den Klick', () => {
    const { patch, isPulsing } = service.focusLink(state({ focusTick: 4 }), 7, 'row');

    expect(isPulsing).toBe(true);
    expect(patch).toEqual({
      focusPersonId: 7,
      focusOrigin: 'row',
      focusTick: 5,
      pulsePersonId: 7,
      pulseOrigin: 'row',
    });
  });

  it('pulsiert im Bearbeiten-Modus nicht, scrollt aber mit', () => {
    const { patch, isPulsing } = service.focusLink(state({ isEditMode: true }), 7, 'tile');

    expect(isPulsing).toBe(false);
    expect(patch).toEqual({ focusPersonId: 7, focusOrigin: 'tile', focusTick: 1 });
  });
});
