import { describe, it, expect } from 'vitest';
import { useEditHistory } from './useEditHistory';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';

const a = createPhotoEdit({ brightness: 10 });
const b = createPhotoEdit({ brightness: 20 });
const c = createPhotoEdit({ brightness: 30 });

describe('useEditHistory', () => {
  it('startet leer', () => {
    const history = useEditHistory();

    expect(history.canUndo.value).toBe(false);
    expect(history.canRedo.value).toBe(false);
    expect(history.undo(a)).toBeNull();
    expect(history.redo(a)).toBeNull();
  });

  it('nimmt eine Änderung zurück', () => {
    const history = useEditHistory();
    history.record(a, 'brightness');

    expect(history.canUndo.value).toBe(true);
    expect(history.undo(b)).toBe(a);
    expect(history.canUndo.value).toBe(false);
  });

  it('stellt eine zurückgenommene Änderung wieder her', () => {
    const history = useEditHistory();
    history.record(a, 'brightness');
    history.undo(b);

    expect(history.canRedo.value).toBe(true);
    expect(history.redo(a)).toBe(b);
    expect(history.canUndo.value).toBe(true);
  });

  it('geht mehrere Schritte in beide Richtungen', () => {
    const history = useEditHistory();
    history.record(a, 'brightness');
    history.record(b, 'contrast');

    expect(history.undo(c)).toBe(b);
    expect(history.undo(b)).toBe(a);
    expect(history.canUndo.value).toBe(false);

    expect(history.redo(a)).toBe(b);
    expect(history.redo(b)).toBe(c);
    expect(history.canRedo.value).toBe(false);
  });

  it('verwirft den Redo-Zweig, sobald nach einem Undo neu geändert wird', () => {
    const history = useEditHistory();
    history.record(a, 'brightness');
    history.undo(b);
    expect(history.canRedo.value).toBe(true);

    history.record(a, 'contrast');

    expect(history.canRedo.value).toBe(false);
  });

  it('fasst aufeinanderfolgende Änderungen derselben Art zu einem Schritt zusammen', () => {
    const history = useEditHistory();
    history.record(a, 'brightness');
    history.record(b, 'brightness');
    history.record(c, 'brightness');

    expect(history.undo(c)).toBe(a);
    expect(history.canUndo.value).toBe(false);
  });

  it('trennt Schritte, sobald die Art wechselt', () => {
    const history = useEditHistory();
    history.record(a, 'brightness');
    history.record(b, 'crop');

    expect(history.undo(c)).toBe(b);
    expect(history.undo(b)).toBe(a);
  });

  it('fasst nach einem Undo nicht mit dem vorigen Schritt zusammen', () => {
    const history = useEditHistory();
    history.record(a, 'brightness');
    history.undo(b);

    history.record(a, 'brightness');

    expect(history.canUndo.value).toBe(true);
    expect(history.undo(b)).toBe(a);
  });

  it('begrenzt die Anzahl gemerkter Schritte', () => {
    const history = useEditHistory(2);
    history.record(a, 'eins');
    history.record(b, 'zwei');
    history.record(c, 'drei');

    expect(history.undo(c)).toBe(c);
    expect(history.undo(b)).toBe(b);
    expect(history.canUndo.value).toBe(false);
  });

  it('verwirft mit clear die gesamte Historie', () => {
    const history = useEditHistory();
    history.record(a, 'brightness');
    history.undo(b);

    history.clear();

    expect(history.canUndo.value).toBe(false);
    expect(history.canRedo.value).toBe(false);
  });
});
