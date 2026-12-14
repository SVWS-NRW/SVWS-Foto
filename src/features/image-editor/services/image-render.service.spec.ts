import { describe, it, expect, vi, afterEach } from 'vitest';
import { ImageRenderService } from './image-render.service';
import { ImageError } from '@/shared/services/image-error.service';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';

const service = new ImageRenderService();
const blob = new Blob(['x'], { type: 'image/jpeg' });

/**
 * jsdom hat kein echtes Canvas. Der Fake zeichnet nichts, protokolliert aber
 * die Aufrufe — damit sind Ausgabegröße, Filter und Transformationskette
 * prüfbar, ohne ein Bild zu rendern.
 */
function fakeContext() {
  return {
    filter: '',
    fillStyle: '',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
    fillRect: vi.fn(),
    scale: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi.fn((_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    })),
    putImageData: vi.fn(),
  };
}

/** Stellt Canvas-Kontext und `createImageBitmap` bereit. */
function stubCanvas(width = 400, height = 300) {
  const context = fakeContext();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D
  );
  const bitmap = { width, height, close: vi.fn() } as unknown as ImageBitmap;
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
  return { context, bitmap };
}

describe('ImageRenderService.renderToCanvas', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('gibt den Zuschnitt in nativer Größe aus', () => {
    const { bitmap } = stubCanvas();

    const canvas = service.renderToCanvas(
      bitmap,
      createPhotoEdit({ crop: { left: 0, top: 0, width: 200, height: 150 } })
    );

    expect(canvas.width).toBe(200);
    expect(canvas.height).toBe(150);
  });

  it('nutzt ohne Zuschnitt das ganze Bild', () => {
    const { bitmap } = stubCanvas();

    const canvas = service.renderToCanvas(bitmap, createPhotoEdit());

    expect(canvas.width).toBe(400);
    expect(canvas.height).toBe(300);
  });

  it('vertauscht die Ausgabemasse bei 90 Grad', () => {
    const { bitmap } = stubCanvas();

    const canvas = service.renderToCanvas(bitmap, createPhotoEdit({ rotation: 90 }));

    expect(canvas.width).toBe(300);
    expect(canvas.height).toBe(400);
  });

  it('begrenzt die längere Seite auf die Obergrenze', () => {
    const { bitmap } = stubCanvas();

    const canvas = service.renderToCanvas(bitmap, createPhotoEdit(), 100);

    expect(Math.max(canvas.width, canvas.height)).toBe(100);
  });

  it('skaliert kleine Ausschnitte nicht hoch', () => {
    const { bitmap } = stubCanvas();

    const canvas = service.renderToCanvas(bitmap, createPhotoEdit(), 5000);

    expect(canvas.width).toBe(400);
  });

  it('setzt die Filterzeichenkette der Farbkorrektur', () => {
    const { context, bitmap } = stubCanvas();

    service.renderToCanvas(bitmap, createPhotoEdit({ brightness: 50 }));

    expect(context.filter).toBe('brightness(1.5)');
  });

  it('legt einen weißen Grund, damit gedrehte Ecken nicht schwarz werden', () => {
    const { context, bitmap } = stubCanvas();

    service.renderToCanvas(bitmap, createPhotoEdit({ fineRotation: 5 }));

    expect(context.fillStyle).toBe('#ffffff');
    expect(context.fillRect).toHaveBeenCalled();
  });

  it('dreht grob um die Bildmitte', () => {
    const { context, bitmap } = stubCanvas();

    service.renderToCanvas(bitmap, createPhotoEdit({ rotation: 180 }));

    expect(context.rotate).toHaveBeenCalledWith(Math.PI);
  });

  it('dreht bei Feinrotation zusätzlich und gleicht den Rand aus', () => {
    const { context, bitmap } = stubCanvas();

    service.renderToCanvas(bitmap, createPhotoEdit({ fineRotation: 5 }));

    expect(context.rotate).toHaveBeenCalledTimes(2);
    // Ausgabeskalierung (1:1) plus Randausgleich (> 1).
    expect(context.scale.mock.calls.some(([faktor]) => Number(faktor) > 1)).toBe(true);
  });

  it('zeichnet das Bild genau einmal (ein Durchgang, kein Zwischen-Canvas)', () => {
    const { context, bitmap } = stubCanvas();

    service.renderToCanvas(bitmap, createPhotoEdit({ rotation: 90, fineRotation: 3, brightness: 20 }));

    expect(context.drawImage).toHaveBeenCalledTimes(1);
  });

  it('liest die Pixel nicht, wenn keine Farbtemperatur gesetzt ist', () => {
    const { context, bitmap } = stubCanvas();

    service.renderToCanvas(bitmap, createPhotoEdit({ brightness: 40, contrast: -20 }));

    expect(context.getImageData).not.toHaveBeenCalled();
  });

  it('läuft für den Weißabgleich genau einmal über die Pixel', () => {
    const { context, bitmap } = stubCanvas();

    service.renderToCanvas(bitmap, createPhotoEdit({ temperature: 60 }));

    expect(context.getImageData).toHaveBeenCalledTimes(1);
    expect(context.putImageData).toHaveBeenCalledTimes(1);
  });

  it('verwendet ein übergebenes Canvas weiter, statt ein neues anzulegen', () => {
    const { bitmap } = stubCanvas();
    const target = document.createElement('canvas');

    const canvas = service.renderToCanvas(bitmap, createPhotoEdit(), 120, target);

    expect(canvas).toBe(target);
    expect(target.width).toBe(120);
  });

  it('meldet einen fehlenden 2D-Kontext als Canvas-Fehler', () => {
    const bitmap = { width: 10, height: 10, close: vi.fn() } as unknown as ImageBitmap;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    expect(() => service.renderToCanvas(bitmap, createPhotoEdit())).toThrow(ImageError);
  });
});

describe('ImageRenderService Export', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('meldet ein nicht dekodierbares Bild als Dekodierfehler', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('kaputt')));

    await expect(service.renderToBlob(blob, createPhotoEdit())).rejects.toMatchObject({ kind: 'decode' });
  });

  it('schließt das Bitmap auch, wenn das Rendern scheitert', async () => {
    const bitmap = { width: 10, height: 10, close: vi.fn() };
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    await expect(service.renderToBlob(blob, createPhotoEdit())).rejects.toBeInstanceOf(ImageError);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it('schließt das Bitmap auch beim Base64-Export', async () => {
    const bitmap = { width: 10, height: 10, close: vi.fn() };
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    await expect(service.renderToBase64(blob, createPhotoEdit())).rejects.toBeInstanceOf(ImageError);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });
});
