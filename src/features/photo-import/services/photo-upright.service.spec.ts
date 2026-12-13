import { describe, it, expect, vi, afterEach, type Mock } from 'vitest';
import { PhotoUprightService } from './photo-upright.service';
import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import type { FaceDetectionService } from '@/features/auto-crop/services/face-detection.service';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';

interface Aufbau {
  upright: PhotoUprightService;
  renderToCanvas: Mock<(bitmap: unknown, edit: PhotoEdit, size: number) => HTMLCanvasElement>;
  close: Mock;
}

/** Renderer und Detektor; `punkte` ist der Punktwert des Gesichts je Lage. */
function service(punkte: Partial<Record<0 | 90 | 270, number>>, quer = true): Aufbau {
  const close = vi.fn();
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width: quer ? 4000 : 3000, height: quer ? 3000 : 4000, close })
  );
  const renderToCanvas = vi.fn((_bitmap: unknown, edit: PhotoEdit, size: number): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    canvas.dataset.rotation = String(edit.rotation);
    return canvas;
  });
  const detectInCanvas = vi.fn(async (canvas: HTMLCanvasElement) => {
    const score = punkte[Number(canvas.dataset.rotation) as 0 | 90 | 270];
    return {
      image: { width: 384, height: 512 },
      faces: score === undefined ? [] : [{ left: 100, top: 80, width: 150, height: 200, score }],
    };
  });
  const upright = new PhotoUprightService(
    { renderToCanvas } as unknown as ImageRenderService,
    { detectInCanvas } as unknown as FaceDetectionService
  );
  return { upright, renderToCanvas, close };
}

describe('PhotoUprightService.rotationFor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('meldet ein Hochformat, ohne es zu prüfen', async () => {
    const { upright, renderToCanvas, close } = service({ 90: 0.97 }, false);

    expect(await upright.rotationFor(new Blob(['x']))).toBe('portrait');
    expect(renderToCanvas).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledOnce();
  });

  it('prüft alle drei Lagen verkleinert und wählt die beste', async () => {
    const { upright, renderToCanvas } = service({ 0: 0.8, 90: 0.6, 270: 0.97 });

    expect(await upright.rotationFor(new Blob(['x']))).toBe(270);
    expect(renderToCanvas.mock.calls.map((call) => [call[1].rotation, call[2]])).toEqual([
      [0, 512],
      [90, 512],
      [270, 512],
    ]);
  });

  it('liefert null, wenn sich keine Lage durchsetzt, und gibt das Bild frei', async () => {
    const { upright, close } = service({});

    expect(await upright.rotationFor(new Blob(['x']))).toBeNull();
    expect(close).toHaveBeenCalledOnce();
  });
});
