import { describe, it, expect, vi, afterEach } from 'vitest';
import { decodeImage } from './decode-image';
import { ImageError } from '@/shared/services/image-error.service';

/** jsdom kennt kein `createImageBitmap` — für den Test wird es gestellt. */
interface BitmapStub {
  readonly bitmap: { width: number; height: number; close: ReturnType<typeof vi.fn> };
  readonly create: ReturnType<typeof vi.fn>;
}

function stubBitmap(width: number, height: number): BitmapStub {
  const bitmap = { width, height, close: vi.fn() };
  const create = vi.fn().mockResolvedValue(bitmap);
  vi.stubGlobal('createImageBitmap', create);
  return { bitmap, create };
}

const blob = new Blob(['x'], { type: 'image/jpeg' });

describe('decodeImage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('dekodiert mit ausdrücklicher EXIF-Ausrichtung', async () => {
    const { create } = stubBitmap(800, 600);

    await decodeImage(blob);

    expect(create).toHaveBeenCalledWith(blob, { imageOrientation: 'from-image' });
  });

  it('liefert das dekodierte Bitmap zurück', async () => {
    const { bitmap } = stubBitmap(800, 600);

    expect(await decodeImage(blob)).toBe(bitmap);
  });

  it('klassifiziert einen Dekodierfehler als ImageError', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('kein gültiges Bild')));

    await expect(decodeImage(blob)).rejects.toBeInstanceOf(ImageError);
  });

  it('bewahrt die technische Ursache des Dekodierfehlers', async () => {
    const cause = new Error('kein gültiges Bild');
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(cause));

    await expect(decodeImage(blob)).rejects.toMatchObject({ kind: 'decode', cause });
  });

  it('lehnt ein Bild ohne darstellbare Fläche ab und gibt es frei', async () => {
    const { bitmap } = stubBitmap(0, 0);

    await expect(decodeImage(blob)).rejects.toMatchObject({ kind: 'decode' });
    expect(bitmap.close).toHaveBeenCalled();
  });
});
