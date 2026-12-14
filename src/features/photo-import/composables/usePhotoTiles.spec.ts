import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { withSetup } from '@/shared/testing/with-setup';
import { usePhotoTiles, type PersonPhotoRef } from './usePhotoTiles';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';
import type { PhotoFile } from '@/shared/types/photo-file.types';

// Canvas-basierten Renderer durch einen leichten Fake ersetzen (jsdom kennt
// kein createImageBitmap); der erzeugte Blob ist beliebig.
const fakeRender = {
  renderToBlob: vi.fn().mockResolvedValue(new Blob(['edited'])),
} as unknown as ImageRenderService;

const anEdit = createPhotoEdit({
  rotation: 90,
  crop: { left: 0, top: 0, width: 100, height: 100 },
  aspectRatio: 1,
});

function photo(fileName: string): PhotoFile {
  return { fileName, blob: new Blob([fileName]) };
}

/** Startet die Pipeline samt zugehörigem Staging-Store im selben Setup-Scope. */
function start() {
  return withSetup(() => ({ tiles: usePhotoTiles({ render: fakeRender }), staging: usePhotoStagingStore() }));
}

const noThumbs = new Map<string, Blob>();

describe('usePhotoTiles', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  it('baut unzugeordnete Import-Kacheln aus den Fotos', () => {
    const { result, app } = start();

    const built = result.tiles.buildImportTiles([photo('a.jpg'), photo('b.png')], noThumbs);

    expect(built.map((t) => t.fileName)).toEqual(['a.jpg', 'b.png']);
    expect(built.every((t) => t.status === 'unassigned' && t.assignedPersonId === null)).toBe(true);
    expect(built[0]?.fileNameWithoutExtension).toBe('a');
    app.unmount();
  });

  it('baut bereits zugeordnete Bearbeiten-Kacheln mit Anzeigenamen', () => {
    const { result, app } = start();
    const student: PersonPhotoRef = { id: 7, nachname: 'Mohnblume', vorname: 'Anna' };

    const built = result.tiles.buildStudentTiles([{ file: photo('student-7.jpg'), student }], noThumbs);

    expect(built[0]).toMatchObject({
      status: 'assigned',
      assignedPersonId: 7,
      displayName: 'Mohnblume, Anna',
    });
    app.unmount();
  });

  it('sortiert die Bearbeiten-Kacheln alphabetisch nach Nachname und Vorname', () => {
    // Der Server liefert die Fotos in beliebiger Reihenfolge; neben der
    // Schülerliste muss die Kachelliste aber dieselbe Ordnung haben.
    const { result, app } = start();
    const items = [
      { file: photo('student-3.jpg'), student: { id: 3, nachname: 'Zirkel', vorname: 'Ada' } },
      { file: photo('student-1.jpg'), student: { id: 1, nachname: 'Ölkanne', vorname: 'Cem' } },
      { file: photo('student-2.jpg'), student: { id: 2, nachname: 'Mohnblume', vorname: 'Berta' } },
      { file: photo('student-4.jpg'), student: { id: 4, nachname: 'Mohnblume', vorname: 'Anna' } },
    ];

    const built = result.tiles.buildStudentTiles(items, noThumbs);

    expect(built.map((kachel) => kachel.displayName)).toEqual([
      'Mohnblume, Anna',
      'Mohnblume, Berta',
      'Ölkanne, Cem',
      'Zirkel, Ada',
    ]);
    app.unmount();
  });

  it('liefert das Originalbild einer bekannten Kachel und null für unbekannte', () => {
    const { result, app } = start();
    const original = photo('a.jpg');
    result.tiles.buildImportTiles([original], noThumbs);

    expect(result.tiles.getOriginalBlob('a.jpg')).toBe(original.blob);
    expect(result.tiles.getOriginalBlob('fehlt.jpg')).toBeNull();
    app.unmount();
  });

  it('merkt eine Bearbeitung und setzt sie per resetEdit wieder zurück', async () => {
    const { result, app } = start();
    result.staging.tiles = result.tiles.buildImportTiles([photo('a.jpg')], noThumbs);

    await result.tiles.applyEdit('a.jpg', anEdit);

    expect(fakeRender.renderToBlob).toHaveBeenCalled();
    expect(result.tiles.getEdit('a.jpg')).toEqual(anEdit);
    expect(result.staging.tiles.find((t) => t.id === 'a.jpg')?.isEdited).toBe(true);

    result.tiles.resetEdit('a.jpg');

    expect(result.tiles.getEdit('a.jpg')).toBeNull();
    expect(result.staging.tiles.find((t) => t.id === 'a.jpg')?.isEdited).toBe(false);
    app.unmount();
  });

  it('ignoriert applyEdit für eine unbekannte Kachel', async () => {
    const { result, app } = start();

    await result.tiles.applyEdit('fehlt.jpg', anEdit);

    expect(result.tiles.getEdit('fehlt.jpg')).toBeNull();
    app.unmount();
  });

  it('rendert beim Speichern nur die bearbeiteten Fotos neu', async () => {
    const { result, app } = start();
    result.staging.tiles = result.tiles.buildImportTiles([photo('a.jpg'), photo('b.jpg')], noThumbs);
    await result.tiles.applyEdit('a.jpg', anEdit);
    vi.mocked(fakeRender.renderToBlob).mockClear();

    const effective = await result.tiles.buildEffectiveFiles(500);

    // Nur die bearbeitete Datei wird gerendert; die unbearbeitete bleibt das Original.
    expect(fakeRender.renderToBlob).toHaveBeenCalledTimes(1);
    expect(effective.size).toBe(2);
    app.unmount();
  });

  it('rendert beim Speichern gleich auf die Zielgröße, statt in voller Auflösung', async () => {
    const { result, app } = start();
    result.staging.tiles = result.tiles.buildImportTiles([photo('a.jpg')], noThumbs);
    await result.tiles.applyEdit('a.jpg', anEdit);
    vi.mocked(fakeRender.renderToBlob).mockClear();

    await result.tiles.buildEffectiveFiles(400);

    expect(fakeRender.renderToBlob).toHaveBeenCalledWith(expect.anything(), anEdit, 400);
    app.unmount();
  });

  it('merkt eine Bearbeitung nicht, wenn das Rendern scheitert', async () => {
    const { result, app } = start();
    result.staging.tiles = result.tiles.buildImportTiles([photo('a.jpg')], noThumbs);
    vi.mocked(fakeRender.renderToBlob).mockRejectedValueOnce(new Error('Canvas weg'));

    await expect(result.tiles.applyEdit('a.jpg', anEdit)).rejects.toThrow('Canvas weg');

    expect(result.tiles.getEdit('a.jpg')).toBeNull();
    expect(result.staging.tiles.find((t) => t.id === 'a.jpg')?.isEdited).toBe(false);
    app.unmount();
  });

  it('verwirft mit clear alle Kacheln und Bearbeitungen', async () => {
    const { result, app } = start();
    result.staging.tiles = result.tiles.buildImportTiles([photo('a.jpg')], noThumbs);
    await result.tiles.applyEdit('a.jpg', anEdit);

    result.tiles.clear();

    expect(result.tiles.getOriginalBlob('a.jpg')).toBeNull();
    expect(result.tiles.getEdit('a.jpg')).toBeNull();
    app.unmount();
  });
});
