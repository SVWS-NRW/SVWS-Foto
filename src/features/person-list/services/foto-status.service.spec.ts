import { describe, it, expect, vi } from 'vitest';
import { FotoStatusService, FOTO_STATUS_CONCURRENCY } from './foto-status.service';
import type { SchuelerApiService } from '@/shared/api/schueler-api.service';

describe('FotoStatusService', () => {
  describe('toChunks', () => {
    const service = new FotoStatusService({} as SchuelerApiService);

    it('zerlegt in volle und einen Restblock', () => {
      expect(service.toChunks([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    });

    it('liefert für eine leere Liste keine Blöcke', () => {
      expect(service.toChunks([], 10)).toEqual([]);
    });

    it('lehnt eine Chunk-Größe von 0 ab', () => {
      expect(() => service.toChunks([1], 0)).toThrow(RangeError);
    });
  });

  describe('loadPersonIdsWithPhoto', () => {
    it('fragt alle Chunks ab und vereinigt die Treffer', async () => {
      const getPersonIdsWithPhoto = vi.fn().mockResolvedValueOnce([1]).mockResolvedValueOnce([3]);
      const service = new FotoStatusService({ getPersonIdsWithPhoto } as unknown as SchuelerApiService);
      vi.spyOn(service, 'toChunks').mockReturnValue([
        [1, 2],
        [3, 4],
      ]);

      const result = await service.loadPersonIdsWithPhoto([1, 2, 3, 4]);

      expect(getPersonIdsWithPhoto).toHaveBeenCalledTimes(2);
      expect([...result]).toEqual([1, 3]);
    });

    it('meldet den Fortschritt nach jedem Chunk', async () => {
      const service = new FotoStatusService({
        getPersonIdsWithPhoto: vi.fn().mockResolvedValue([]),
      } as unknown as SchuelerApiService);
      vi.spyOn(service, 'toChunks').mockReturnValue([[1], [2]]);
      const onProgress = vi.fn();

      await service.loadPersonIdsWithPhoto([1, 2], onProgress);

      expect(onProgress.mock.calls).toEqual([[0.5], [1]]);
    });

    it('liefert eine leere Menge, wenn kein Schüler ein Foto hat', async () => {
      const service = new FotoStatusService({
        getPersonIdsWithPhoto: vi.fn().mockResolvedValue([]),
      } as unknown as SchuelerApiService);

      await expect(service.loadPersonIdsWithPhoto([1, 2])).resolves.toEqual(new Set());
    });

    it('fragt die Blöcke parallel ab, aber höchstens FOTO_STATUS_CONCURRENCY zugleich', async () => {
      let laufend = 0;
      let hoechstens = 0;
      const getPersonIdsWithPhoto = vi.fn(async (chunk: number[]) => {
        laufend += 1;
        hoechstens = Math.max(hoechstens, laufend);
        await new Promise((resolve) => setTimeout(resolve, 0));
        laufend -= 1;
        return chunk;
      });
      const service = new FotoStatusService({ getPersonIdsWithPhoto } as unknown as SchuelerApiService);
      vi.spyOn(service, 'toChunks').mockReturnValue([[1], [2], [3], [4], [5]]);

      const result = await service.loadPersonIdsWithPhoto([1, 2, 3, 4, 5]);

      expect(getPersonIdsWithPhoto).toHaveBeenCalledTimes(5);
      expect(hoechstens).toBe(FOTO_STATUS_CONCURRENCY);
      expect([...result].sort()).toEqual([1, 2, 3, 4, 5]);
    });
  });
});
