import { describe, it, expect, vi } from 'vitest';
import { PhotoThumbnailService } from './photo-thumbnail.service';
import type { ImageScalingService } from '@/shared/services/image-scaling.service';
import type { PhotoFile } from '@/shared/types/photo-file.types';

function fotos(...namen: string[]): PhotoFile[] {
  return namen.map((fileName) => ({ fileName, blob: new Blob(['x']) }));
}

function scaling(scaleToBlob = vi.fn().mockResolvedValue(new Blob(['t']))): ImageScalingService {
  return { scaleToBlob } as unknown as ImageScalingService;
}

describe('PhotoThumbnailService', () => {
  it('erzeugt für jede Datei ein Thumbnail', async () => {
    const service = new PhotoThumbnailService(scaling(), 2);

    const result = await service.generate(fotos('a.jpg', 'b.jpg', 'c.jpg'));

    expect([...result.keys()]).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
    expect(result.get('a.jpg')).toBeInstanceOf(Blob);
  });

  it('meldet den Fortschritt bis 1', async () => {
    const service = new PhotoThumbnailService(scaling(), 2);
    const onProgress = vi.fn();

    await service.generate(fotos('a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'), onProgress);

    expect(onProgress).toHaveBeenCalledTimes(4);
    expect(onProgress).toHaveBeenLastCalledWith(1);
  });

  it('überspringt ein defektes Bild, ohne den Rest abzubrechen', async () => {
    const scaleToBlob = vi
      .fn()
      .mockResolvedValueOnce(new Blob(['a']))
      .mockRejectedValueOnce(new Error('kaputt'))
      .mockResolvedValueOnce(new Blob(['c']));
    const service = new PhotoThumbnailService(scaling(scaleToBlob), 1);

    const result = await service.generate(fotos('a.jpg', 'b.jpg', 'c.jpg'));

    expect([...result.keys()]).toEqual(['a.jpg', 'c.jpg']);
  });

  it('respektiert die Parallelitäts-Grenze', async () => {
    let laufend = 0;
    let maxLaufend = 0;
    const scaleToBlob = vi.fn().mockImplementation(async () => {
      laufend += 1;
      maxLaufend = Math.max(maxLaufend, laufend);
      await Promise.resolve();
      laufend -= 1;
      return new Blob(['t']);
    });
    const service = new PhotoThumbnailService(scaling(scaleToBlob), 2);

    await service.generate(fotos('a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg'));

    expect(maxLaufend).toBeLessThanOrEqual(2);
  });

  it('liefert für einen leeren Ordner eine leere Map und Fortschritt 1', async () => {
    const onProgress = vi.fn();
    const service = new PhotoThumbnailService(scaling());

    const result = await service.generate([], onProgress);

    expect(result.size).toBe(0);
    expect(onProgress).toHaveBeenCalledWith(1);
  });
});
