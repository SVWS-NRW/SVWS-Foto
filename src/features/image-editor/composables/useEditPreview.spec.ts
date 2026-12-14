import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { withSetup } from '@/shared/testing/with-setup';
import { useEditPreview } from './useEditPreview';
import type { ImageRenderService } from '../services/image-render.service';
import { createPhotoEdit, type PhotoEdit } from '@/shared/types/photo-edit.types';

const original = new Blob(['original'], { type: 'image/jpeg' });
const gedreht = new Blob(['gedreht'], { type: 'image/jpeg' });

type RenderToCanvas = (
  bitmap: ImageBitmap,
  edit: PhotoEdit,
  maxSize?: number,
  target?: HTMLCanvasElement
) => HTMLCanvasElement;

function fakeRender() {
  return {
    renderToCanvas: vi.fn<RenderToCanvas>(() => document.createElement('canvas')),
    renderRotated: vi.fn().mockResolvedValue(gedreht),
  };
}

/** Startet die Vorschau samt Bitmap-Stub im Setup-Kontext. */
function start(bitmapSize = { width: 800, height: 600 }) {
  const bitmap = { ...bitmapSize, close: vi.fn() };
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
  const render = fakeRender();
  const { result, app } = withSetup(() => useEditPreview(render as unknown as ImageRenderService));
  return { preview: result, app, render, bitmap };
}

describe('useEditPreview', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:vorschau');
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('load', () => {
    it('dekodiert das Original genau einmal', async () => {
      const { preview, app } = start();

      await preview.load(original);

      expect(globalThis.createImageBitmap).toHaveBeenCalledTimes(1);
      app.unmount();
    });

    it('meldet ein nicht dekodierbares Bild als Fehler', async () => {
      vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('kaputt')));
      const { result: preview, app } = withSetup(() =>
        useEditPreview(fakeRender() as unknown as ImageRenderService)
      );

      await preview.load(original);

      expect(preview.error.value).not.toBeNull();
      expect(preview.isRendering.value).toBe(false);
      app.unmount();
    });
  });

  describe('updateDisplay', () => {
    it('nutzt ohne Drehung das Original, ohne zu rendern', async () => {
      const { preview, app, render } = start();
      await preview.load(original);

      await preview.updateDisplay(0);

      expect(render.renderRotated).not.toHaveBeenCalled();
      expect(preview.displayBlob()).toBe(original);
      expect(preview.displayUrl.value).toBe('blob:vorschau');
      app.unmount();
    });

    it('rendert das grob gedrehte Anzeigebild', async () => {
      const { preview, app, render } = start();
      await preview.load(original);

      await preview.updateDisplay(90);

      expect(render.renderRotated).toHaveBeenCalledWith(original, 90);
      expect(preview.displayBlob()).toBe(gedreht);
      app.unmount();
    });

    it('gibt die vorherige Anzeige-URL frei', async () => {
      const { preview, app } = start();
      await preview.load(original);
      await preview.updateDisplay(0);

      await preview.updateDisplay(90);

      expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledWith('blob:vorschau');
      app.unmount();
    });
  });

  describe('updatePreview', () => {
    it('zeichnet aus dem zwischengespeicherten Bitmap, ohne neu zu dekodieren', async () => {
      const { preview, app, render, bitmap } = start();
      await preview.load(original);
      vi.mocked(globalThis.createImageBitmap).mockClear();

      preview.updatePreview(createPhotoEdit({ brightness: 20 }));
      preview.updatePreview(createPhotoEdit({ brightness: 40 }));

      expect(globalThis.createImageBitmap).not.toHaveBeenCalled();
      expect(render.renderToCanvas).toHaveBeenCalledTimes(2);
      expect(render.renderToCanvas.mock.calls[0]?.[0]).toBe(bitmap);
      expect(preview.previewCanvas.value).not.toBeNull();
      app.unmount();
    });

    it('verwendet dasselbe Canvas weiter, statt je Schritt ein neues zu erzeugen', async () => {
      const { preview, app, render } = start();
      await preview.load(original);

      preview.updatePreview(createPhotoEdit());
      const erstes = preview.previewCanvas.value;
      preview.updatePreview(createPhotoEdit({ contrast: 10 }));

      expect(render.renderToCanvas.mock.calls[1]?.[3]).toBe(erstes);
      app.unmount();
    });

    it('tut nichts, solange kein Bild geladen ist', () => {
      const { preview, app, render } = start();

      preview.updatePreview(createPhotoEdit());

      expect(render.renderToCanvas).not.toHaveBeenCalled();
      app.unmount();
    });
  });

  describe('release', () => {
    it('gibt Bitmap und Objekt-URL frei', async () => {
      const { preview, app, bitmap } = start();
      await preview.load(original);
      await preview.updateDisplay(0);

      preview.release();

      expect(bitmap.close).toHaveBeenCalled();
      expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledWith('blob:vorschau');
      expect(preview.displayUrl.value).toBeNull();
      expect(preview.previewCanvas.value).toBeNull();
      app.unmount();
    });

    it('gibt das Bitmap auch beim Verlassen des Scopes frei', async () => {
      const { preview, app, bitmap } = start();
      await preview.load(original);

      app.unmount();

      expect(bitmap.close).toHaveBeenCalled();
    });

    it('gibt beim Laden des nächsten Fotos das vorige Bitmap frei', async () => {
      const { preview, app, bitmap } = start();
      await preview.load(original);

      await preview.load(new Blob(['zweites']));

      expect(bitmap.close).toHaveBeenCalled();
      app.unmount();
    });
  });
});
