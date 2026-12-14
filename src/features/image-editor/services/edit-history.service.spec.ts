import { describe, it, expect } from 'vitest';
import { EditHistoryService } from './edit-history.service';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';

const a = createPhotoEdit({ brightness: 10 });
const b = createPhotoEdit({ brightness: 20 });
const c = createPhotoEdit({ brightness: 30 });
const empty = EditHistoryService.EMPTY;

describe('EditHistoryService', () => {
  const service = new EditHistoryService(2);

  it('merkt den Zustand vor der Änderung und verwirft den Redo-Zweig', () => {
    const state = service.record({ past: [], future: [c], lastKey: null }, a, 'brightness');

    expect(state).toEqual({ past: [a], future: [], lastKey: 'brightness' });
  });

  it('fasst gleichartige Folgeänderungen zu einem Schritt zusammen', () => {
    const state = service.record(service.record(empty, a, 'brightness'), b, 'brightness');

    expect(state.past).toEqual([a]);
  });

  it('hält höchstens `limit` Schritte', () => {
    let state = service.record(empty, a, 'brightness');
    state = service.record(state, b, 'contrast');
    state = service.record(state, c, 'saturation');

    expect(state.past).toEqual([b, c]);
  });

  it('geht zurück und vor und beendet dabei das Zusammenfassen', () => {
    const recorded = service.record(empty, a, 'brightness');

    const back = service.undo(recorded, b);
    expect(back.edit).toBe(a);
    expect(back.state).toEqual({ past: [], future: [b], lastKey: null });

    const forward = service.redo(back.state, a);
    expect(forward.edit).toBe(b);
    expect(forward.state).toEqual({ past: [a], future: [], lastKey: null });
  });

  it('lässt die Historie unverändert, wenn es keinen Schritt gibt', () => {
    expect(service.undo(empty, a)).toEqual({ state: empty, edit: null });
    expect(service.redo(empty, a)).toEqual({ state: empty, edit: null });
  });
});
