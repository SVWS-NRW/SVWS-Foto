import { describe, it, expect } from 'vitest';
import { PhotoTileInteractionService, type TileInteractionState } from './photo-tile-interaction.service';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

function tile(assignedPersonId: number | null, extra: Partial<PhotoTileViewModel> = {}): PhotoTileViewModel {
  return {
    id: 'a.jpg',
    fileName: 'a.jpg',
    fileNameWithoutExtension: 'a',
    previewUrl: 'blob:x',
    displayName: 'a.jpg',
    status: assignedPersonId === null ? 'unassigned' : 'assigned',
    assignedPersonId,
    isEdited: false,
    ...extra,
  };
}

const service = new PhotoTileInteractionService();
const ruhe: TileInteractionState = { isEditMode: false, hasMultiSelection: false, selectedPersonId: null };

describe('PhotoTileInteractionService — Klick', () => {
  it('wählt nach Zusatztaste: Shift vor Strg', () => {
    expect(service.selectionAction({ shift: true, toggle: true })).toBe('extend');
    expect(service.selectionAction({ shift: false, toggle: true })).toBe('toggle');
    expect(service.selectionAction({ shift: false, toggle: false })).toBe('single');
  });

  it('lässt nur zugeordnete Kacheln pulsieren', () => {
    expect(service.focusTargetAfterSelect(tile(7))).toBe(7);
    expect(service.focusTargetAfterSelect(tile(null))).toBeNull();
    expect(service.focusTargetAfterSelect(undefined)).toBeNull();
  });

  it('markiert beim Rechtsklick nur außerhalb einer Mehrfachauswahl neu', () => {
    expect(service.selectsOnContext(['a.jpg', 'b.jpg'], 'a.jpg')).toBe(false);
    expect(service.selectsOnContext(['a.jpg', 'b.jpg'], 'c.jpg')).toBe(true);
  });

  it('begrenzt den Stapellauf bei Mehrfachauswahl auf die markierten Kacheln', () => {
    expect(service.batchScope(true, ['a.jpg', 'b.jpg'])).toEqual(['a.jpg', 'b.jpg']);
    expect(service.batchScope(false, ['a.jpg'])).toBeNull();
  });
});

describe('PhotoTileInteractionService — Doppelklick', () => {
  it('öffnet im Bearbeiten-Modus den Editor', () => {
    expect(service.activation(tile(7), { ...ruhe, isEditMode: true })).toEqual({ kind: 'openEditor' });
  });

  it('ordnet bei Mehrfachauswahl oder unbekannter Kachel nichts zu', () => {
    expect(service.activation(tile(null), { ...ruhe, hasMultiSelection: true, selectedPersonId: 3 })).toEqual(
      {
        kind: 'none',
      }
    );
    expect(service.activation(undefined, { ...ruhe, selectedPersonId: 3 })).toEqual({ kind: 'none' });
  });

  it('hebt eine Zuordnung auf bzw. weist die markierte Person zu', () => {
    expect(service.activation(tile(7), ruhe)).toEqual({ kind: 'unassign' });
    expect(service.activation(tile(null), { ...ruhe, selectedPersonId: 3 })).toEqual({
      kind: 'assign',
      idPerson: 3,
    });
    expect(service.activation(tile(null), ruhe)).toEqual({ kind: 'none' });
  });
});

describe('PhotoTileInteractionService — Kontextmenü', () => {
  it('bietet im Import-Modus Zuweisen und Aufheben, dann die Bearbeitung', () => {
    expect(service.menuEntries(tile(null, { isEdited: true }), { ...ruhe, selectedPersonId: 3 })).toEqual([
      { action: 'assign', disabled: false },
      { action: 'unassign', disabled: true },
      { action: 'separator' },
      { action: 'edit', disabled: false },
      { action: 'resetEdit', disabled: false },
    ]);
  });

  it('sperrt Zuweisen ohne markierte Person, bei Zuordnung und bei Mehrfachauswahl', () => {
    const zuweisen = (t: PhotoTileViewModel, s: TileInteractionState): unknown =>
      service.menuEntries(t, s)[0];

    expect(zuweisen(tile(null), ruhe)).toEqual({ action: 'assign', disabled: true });
    expect(zuweisen(tile(7), { ...ruhe, selectedPersonId: 3 })).toEqual({ action: 'assign', disabled: true });
    expect(zuweisen(tile(null), { ...ruhe, selectedPersonId: 3, hasMultiSelection: true })).toEqual({
      action: 'assign',
      disabled: true,
    });
  });

  it('bietet im Bearbeiten-Modus Entkoppeln bzw. dessen Aufheben', () => {
    const edit = { ...ruhe, isEditMode: true };

    expect(service.menuEntries(tile(7), edit).at(-1)).toEqual({ action: 'decouple', disabled: false });
    expect(service.menuEntries(tile(7, { markedForDeletion: true }), edit).at(-1)).toEqual({
      action: 'recouple',
      disabled: false,
    });
    expect(service.menuEntries(null, edit)[1]).toEqual({ action: 'resetEdit', disabled: true });
  });
});
