import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PhotoTileCache } from './photo-tile-cache.service';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';

const foto = (fileName: string): { fileName: string; blob: Blob } => ({
  fileName,
  blob: new Blob([fileName]),
});
const anEdit = createPhotoEdit({ rotation: 90 });

describe('PhotoTileCache', () => {
  let counters = 0;
  beforeEach(() => {
    counters = 0;
    globalThis.URL.createObjectURL = vi.fn(() => `blob:${++counters}`);
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  it('erzeugt die Vorschau aus dem Thumbnail, sonst aus dem Original', () => {
    const cache = new PhotoTileCache();
    const thumb = new Blob(['klein']);
    const withoutThumb = foto('b.jpg');

    expect(cache.register(foto('a.jpg'), thumb)).toBe('blob:1');
    cache.register(withoutThumb, undefined);

    expect(URL.createObjectURL).toHaveBeenNthCalledWith(1, thumb);
    expect(URL.createObjectURL).toHaveBeenNthCalledWith(2, withoutThumb.blob);
    expect(cache.original('a.jpg')?.fileName).toBe('a.jpg');
  });

  it('ersetzt die bearbeitete Vorschau und gibt die alte frei', () => {
    const cache = new PhotoTileCache();
    cache.register(foto('a.jpg'), undefined);

    const erste = cache.setEdit('a.jpg', anEdit, new Blob(['e1']));
    const zweite = cache.setEdit('a.jpg', anEdit, new Blob(['e2']));

    expect(erste).not.toBe(zweite);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(erste);
    expect(cache.edit('a.jpg')).toEqual(anEdit);
    expect([...cache.editEntries()].map(([name]) => name)).toEqual(['a.jpg']);
  });

  it('verwirft eine Bearbeitung und liefert die Original-Vorschau', () => {
    const cache = new PhotoTileCache();
    const vorschau = cache.register(foto('a.jpg'), undefined);
    const bearbeitet = cache.setEdit('a.jpg', anEdit, new Blob(['e']));

    expect(cache.clearEdit('a.jpg')).toBe(vorschau);
    expect(cache.edit('a.jpg')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(bearbeitet);
  });

  it('gibt einzelne Kacheln vollständig frei', () => {
    const cache = new PhotoTileCache();
    const a = cache.register(foto('a.jpg'), undefined);
    cache.register(foto('b.jpg'), undefined);
    const bearbeitet = cache.setEdit('a.jpg', anEdit, new Blob(['e']));

    cache.release(['a.jpg']);

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(a);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(bearbeitet);
    expect(cache.original('a.jpg')).toBeUndefined();
    expect(cache.edit('a.jpg')).toBeNull();
    expect([...cache.allFiles().keys()]).toEqual(['b.jpg']);
  });

  it('gibt beim Zurücksetzen alle URLs frei und leert den Bestand', () => {
    const cache = new PhotoTileCache();
    cache.register(foto('a.jpg'), undefined);
    cache.setEdit('a.jpg', anEdit, new Blob(['e']));

    cache.reset();

    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
    expect(cache.original('a.jpg')).toBeUndefined();
    expect(cache.edit('a.jpg')).toBeNull();
  });

  it('gibt mit revokeAll nur die URLs frei, die Originale bleiben', () => {
    const cache = new PhotoTileCache();
    cache.register(foto('a.jpg'), undefined);

    cache.revokeAll();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
    expect(cache.original('a.jpg')).toBeDefined();
    expect(cache.clearEdit('a.jpg')).toBeUndefined();
  });
});
