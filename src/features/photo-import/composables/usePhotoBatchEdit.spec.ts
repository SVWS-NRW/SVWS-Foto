import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ref } from 'vue';
import { usePhotoBatchEdit } from './usePhotoBatchEdit';
import type { usePhotoTiles } from './usePhotoTiles';
import type { useAutoCrop } from '@/features/auto-crop/composables/useAutoCrop';
import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import type { FaceDetectionService } from '@/features/auto-crop/services/face-detection.service';
import type { FaceBox } from '@/features/auto-crop/types/auto-crop.types';
import { createPhotoEdit, type PhotoEdit } from '@/shared/types/photo-edit.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

const zuschnitt = { left: 10, top: 20, width: 300, height: 400 };

function tile(fileName: string): PhotoTileViewModel {
  return {
    id: fileName,
    fileName,
    fileNameWithoutExtension: fileName.replace(/\.jpg$/, ''),
    previewUrl: 'blob:x',
    displayName: fileName,
    status: 'unassigned',
    assignedPersonId: null,
    isEdited: false,
  };
}

/** Baut die Stapelverarbeitung mit vollständig gestellten Abhängigkeiten. */
function start(
  options: {
    fileNames?: string[];
    edits?: Map<string, PhotoEdit>;
    blobs?: Set<string>;
    render?: ImageRenderService;
    detector?: FaceDetectionService;
  } = {}
) {
  const fileNames = options.fileNames ?? ['a.jpg', 'b.jpg'];
  const edits = options.edits ?? new Map<string, PhotoEdit>();
  const vorhandeneBlobs = options.blobs ?? new Set(fileNames);

  const applyEdit = vi.fn<(fileName: string, edit: PhotoEdit) => Promise<void>>(async () => undefined);
  const tiles = {
    getOriginalBlob: vi.fn((fileName: string) =>
      vorhandeneBlobs.has(fileName) ? new Blob([fileName]) : null
    ),
    getEdit: vi.fn((fileName: string) => edits.get(fileName) ?? null),
    applyEdit,
  } as unknown as ReturnType<typeof usePhotoTiles>;

  const computeEditFor = vi.fn(async () => ({
    status: 'cropped' as const,
    value: createPhotoEdit({ rotation: 0, crop: zuschnitt, aspectRatio: 3 / 4 }),
  }));
  const autoCrop = { computeEditFor } as unknown as ReturnType<typeof useAutoCrop>;

  const batch = usePhotoBatchEdit({
    tiles,
    rows: ref(fileNames.map(tile)),
    autoCrop,
    ...(options.render === undefined ? {} : { render: options.render }),
    ...(options.detector === undefined ? {} : { detector: options.detector }),
  });
  return { batch, applyEdit, computeEditFor, tiles };
}

describe('usePhotoBatchEdit Auto-Zuschnitt', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('setzt für jedes Foto einen Ausschnitt', async () => {
    const { batch, applyEdit } = start();

    const result = await batch.run({ upright: false, crop: true, style: 'passport' });

    expect(result.cropped).toBe(2);
    expect(result.withoutFace).toBe(0);
    expect(applyEdit).toHaveBeenCalledTimes(2);
    expect(applyEdit.mock.calls[0]?.[1].crop).toEqual(zuschnitt);
  });

  it('lässt Fotos ohne erkennbares Gesicht unverändert', async () => {
    const { batch, applyEdit, computeEditFor } = start();
    computeEditFor.mockResolvedValue({ status: 'noFace' } as never);

    const result = await batch.run({ upright: false, crop: true, style: 'passport' });

    expect(result.withoutFace).toBe(2);
    expect(result.cropped).toBe(0);
    expect(applyEdit).not.toHaveBeenCalled();
  });

  it('erhält bereits eingestellte Bildkorrekturen', async () => {
    const edits = new Map([['a.jpg', createPhotoEdit({ brightness: 40, temperature: -20 })]]);
    const { batch, applyEdit } = start({ fileNames: ['a.jpg'], edits });

    await batch.run({ upright: false, crop: true, style: 'passport' });

    expect(applyEdit.mock.calls[0]?.[1]).toMatchObject({ brightness: 40, temperature: -20, crop: zuschnitt });
  });

  it('erkennt auf dem Original und setzt die Drehung deshalb auf 0', async () => {
    const edits = new Map([['a.jpg', createPhotoEdit({ rotation: 90, fineRotation: 4 })]]);
    const { batch, applyEdit } = start({ fileNames: ['a.jpg'], edits });

    await batch.run({ upright: false, crop: true, style: 'passport' });

    expect(applyEdit.mock.calls[0]?.[1]).toMatchObject({ rotation: 0, fineRotation: 0 });
  });

  it('tut nichts, wenn kein Schritt gewählt ist', async () => {
    const { batch, applyEdit, computeEditFor } = start();

    const result = await batch.run({ upright: false, crop: false, style: 'passport' });

    expect(result).toMatchObject({ uprighted: 0, uprightUnknown: 0, cropped: 0, withoutFace: 0 });
    expect(computeEditFor).not.toHaveBeenCalled();
    expect(applyEdit).not.toHaveBeenCalled();
  });

  it('reicht den gewählten Rahmen-Stil durch', async () => {
    const { batch, computeEditFor } = start({ fileNames: ['a.jpg'] });

    await batch.run({ upright: false, crop: true, style: 'portrait' });

    expect(computeEditFor).toHaveBeenCalledWith(expect.any(Blob), 3 / 4, 'portrait', 0);
  });
});

describe('usePhotoBatchEdit Tonwerte', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('lässt Tonwerte unverändert, wenn nur zugeschnitten wird', async () => {
    const { batch, applyEdit } = start({ fileNames: ['a.jpg'] });

    await batch.run({ upright: false, crop: true, style: 'passport' });

    const edit = applyEdit.mock.calls[0]?.[1];
    expect(edit).toMatchObject({ crop: zuschnitt });
    expect(edit).toMatchObject({ brightness: 0, contrast: 0, saturation: 0, temperature: 0 });
  });
});

describe('usePhotoBatchEdit Auswahl, Fortschritt und Fehler', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('beschränkt den Lauf auf die übergebenen Kacheln', async () => {
    const { batch, applyEdit } = start({ fileNames: ['a.jpg', 'b.jpg', 'c.jpg'] });

    await batch.run({ upright: false, crop: true, style: 'passport', tileIds: ['b.jpg'] });

    expect(applyEdit).toHaveBeenCalledTimes(1);
    expect(applyEdit.mock.calls[0]?.[0]).toBe('b.jpg');
  });

  it('meldet den Fortschritt und endet bei 1', async () => {
    const { batch } = start({ fileNames: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'] });
    const werte: number[] = [];

    await batch.run({ upright: false, crop: true, style: 'passport' }, (value) => werte.push(value));

    expect(werte).toEqual([0.25, 0.5, 0.75, 1]);
  });

  it('vermerkt ein verlorengegangenes Bild als Fehler', async () => {
    const { batch } = start({ fileNames: ['a.jpg', 'b.jpg'], blobs: new Set(['a.jpg']) });

    const result = await batch.run({ upright: false, crop: true, style: 'passport' });

    expect(result.cropped).toBe(1);
    expect(result.errors.get('b.jpg')).toBeDefined();
  });

  it('bricht bei einem Fehler nicht ab, sondern arbeitet weiter', async () => {
    const { batch, computeEditFor } = start({ fileNames: ['a.jpg', 'b.jpg', 'c.jpg'] });
    computeEditFor.mockRejectedValueOnce(new Error('Canvas weg'));

    const result = await batch.run({ upright: false, crop: true, style: 'passport' });

    expect(result.errors.size).toBe(1);
    expect(result.cropped).toBe(2);
  });

  it('meldet den Fehler mit einer verständlichen Meldung', async () => {
    const { batch, computeEditFor } = start({ fileNames: ['a.jpg'] });
    computeEditFor.mockRejectedValueOnce(new Error('Canvas weg'));

    const result = await batch.run({ upright: false, crop: true, style: 'passport' });

    expect(result.errors.get('a.jpg')).toEqual(expect.any(String));
    expect(result.errors.get('a.jpg')).not.toContain('Canvas weg');
  });

  it('kommt mit einer leeren Kachelliste zurecht', async () => {
    const { batch } = start({ fileNames: [] });

    const result = await batch.run({ upright: false, crop: true, style: 'passport' });

    expect(result).toMatchObject({ cropped: 0, withoutFace: 0 });
    expect(result.errors.size).toBe(0);
  });
});

describe('usePhotoBatchEdit Aufrichten', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Gesicht in der Größenordnung eines Passbilds, mit Punktwert des Modells. */
  function gesicht(score: number): FaceBox {
    return { left: 100, top: 80, width: 150, height: 200, score };
  }

  /**
   * Renderer- und Detektor-Attrappe.
   *
   * @param punkte - Punktwert je geprüfter Lage (0 = ungedreht). Gemessene
   *        Größenordnung: aufrecht 0,95-0,98, quer 0,77-0,89, kopfüber 0,53-0,74.
   * @param quer - liegt das Foto quer? (sonst wird gar nicht geprüft)
   */
  function aufrichtung(punkte: Partial<Record<0 | 90 | 270, number>>, quer = true) {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: quer ? 4000 : 3000, height: quer ? 3000 : 4000, close: vi.fn() })
    );
    const gedreht = new Blob(['gedreht']);
    const renderToCanvas = vi.fn((_bitmap: unknown, edit: PhotoEdit) => {
      const canvas = document.createElement('canvas');
      canvas.width = 384;
      canvas.height = 512;
      canvas.dataset.rotation = String(edit.rotation);
      return canvas;
    });
    const renderRotated = vi.fn(async () => gedreht);
    const detectInCanvas = vi.fn(async (canvas: HTMLCanvasElement) => {
      const score = punkte[Number(canvas.dataset.rotation) as 0 | 90 | 270];
      return {
        image: { width: canvas.width, height: canvas.height },
        faces: score === undefined ? [] : [gesicht(score)],
      };
    });
    return {
      gedreht,
      renderRotated,
      render: { renderToCanvas, renderRotated } as unknown as ImageRenderService,
      detector: { detectInCanvas } as unknown as FaceDetectionService,
    };
  }

  it('dreht in die Lage mit dem höchsten Punktwert', async () => {
    const stubs = aufrichtung({ 0: 0.82, 90: 0.64, 270: 0.97 });
    const { batch, applyEdit } = start({
      fileNames: ['a.jpg'],
      render: stubs.render,
      detector: stubs.detector,
    });

    const result = await batch.run({ upright: true, crop: false, style: 'passport' });

    expect(result.uprighted).toBe(1);
    expect(applyEdit).toHaveBeenCalledWith('a.jpg', expect.objectContaining({ rotation: 270 }));
  });

  it('dreht ebenso in die andere Richtung', async () => {
    const stubs = aufrichtung({ 0: 0.8, 90: 0.96, 270: 0.55 });
    const { batch, applyEdit } = start({
      fileNames: ['a.jpg'],
      render: stubs.render,
      detector: stubs.detector,
    });

    await batch.run({ upright: true, crop: false, style: 'passport' });

    expect(applyEdit).toHaveBeenCalledWith('a.jpg', expect.objectContaining({ rotation: 90 }));
  });

  it('lässt ein Querformat mit aufrechtem Gesicht in Ruhe', async () => {
    // Breiter Ausschnitt mit stehender Person - Drehen wäre hier der Fehler.
    const stubs = aufrichtung({ 0: 0.97, 90: 0.7, 270: 0.6 });
    const { batch, applyEdit } = start({
      fileNames: ['a.jpg'],
      render: stubs.render,
      detector: stubs.detector,
    });

    const result = await batch.run({ upright: true, crop: false, style: 'passport' });

    expect(result).toMatchObject({ uprighted: 0, uprightUnknown: 0 });
    expect(applyEdit).not.toHaveBeenCalled();
  });

  it('lässt ein Foto liegen, dessen Lage sich nicht bestimmen lässt', async () => {
    const stubs = aufrichtung({});
    const { batch, applyEdit } = start({
      fileNames: ['a.jpg'],
      render: stubs.render,
      detector: stubs.detector,
    });

    const result = await batch.run({ upright: true, crop: false, style: 'passport' });

    expect(result).toMatchObject({ uprighted: 0, uprightUnknown: 1 });
    expect(applyEdit).not.toHaveBeenCalled();
  });

  it('dreht bei einem Patt lieber gar nicht', async () => {
    const stubs = aufrichtung({ 90: 0.9, 270: 0.89 });
    const { batch, applyEdit } = start({
      fileNames: ['a.jpg'],
      render: stubs.render,
      detector: stubs.detector,
    });

    const result = await batch.run({ upright: true, crop: false, style: 'passport' });

    expect(result.uprightUnknown).toBe(1);
    expect(applyEdit).not.toHaveBeenCalled();
  });

  it('fasst ein Hochformat gar nicht erst an', async () => {
    const stubs = aufrichtung({ 90: 0.96 }, false);
    const { batch, applyEdit } = start({
      fileNames: ['a.jpg'],
      render: stubs.render,
      detector: stubs.detector,
    });

    const result = await batch.run({ upright: true, crop: false, style: 'passport' });

    expect(result).toMatchObject({ uprighted: 0, uprightUnknown: 0 });
    expect(stubs.render.renderToCanvas).not.toHaveBeenCalled();
    expect(applyEdit).not.toHaveBeenCalled();
  });

  it('schneidet nach dem Drehen auf dem GEDREHTEN Bild zu', async () => {
    // Sonst läge der Ausschnitt in einem Pixelraum, den es nicht mehr gibt.
    const stubs = aufrichtung({ 0: 0.8, 90: 0.6, 270: 0.97 });
    const { batch, computeEditFor } = start({
      fileNames: ['a.jpg'],
      render: stubs.render,
      detector: stubs.detector,
    });

    await batch.run({ upright: true, crop: true, style: 'passport' });

    expect(stubs.renderRotated).toHaveBeenCalledOnce();
    expect(computeEditFor).toHaveBeenCalledWith(stubs.gedreht, 3 / 4, 'passport', 270);
  });

  it('übernimmt die Bearbeitung nur einmal je Foto', async () => {
    // Aufrichten und Zuschnitt laufen nacheinander am selben Foto; übernommen
    // wird erst danach - sonst entstünden zwei Thumbnail-Renders je Foto.
    const stubs = aufrichtung({ 0: 0.8, 90: 0.6, 270: 0.97 });
    const { batch, applyEdit } = start({
      fileNames: ['a.jpg', 'b.jpg'],
      render: stubs.render,
      detector: stubs.detector,
    });

    const result = await batch.run({ upright: true, crop: true, style: 'passport' });

    expect(result).toMatchObject({ uprighted: 2, cropped: 2 });
    expect(applyEdit).toHaveBeenCalledTimes(2);
    expect(applyEdit.mock.calls.map((call) => call[0])).toEqual(['a.jpg', 'b.jpg']);
  });

  it('prüft alle drei Lagen - auch die ungedrehte', async () => {
    const stubs = aufrichtung({ 0: 0.8, 90: 0.6, 270: 0.97 });
    const { batch } = start({ fileNames: ['a.jpg'], render: stubs.render, detector: stubs.detector });

    await batch.run({ upright: true, crop: false, style: 'passport' });

    const gedrehte = stubs.render.renderToCanvas as unknown as { mock: { calls: unknown[][] } };
    expect(gedrehte.mock.calls.map((call) => (call[1] as PhotoEdit).rotation)).toEqual([0, 90, 270]);
  });
});
