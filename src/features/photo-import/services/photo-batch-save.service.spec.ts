import { describe, it, expect, vi } from 'vitest';
import { PhotoBatchSaveService } from './photo-batch-save.service';
import { BATCH_CHUNK_SIZE } from '@/shared/api/schueler-api.service';
import type { ImageScalingService } from '@/shared/services/image-scaling.service';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import { SvwsApiError } from '@/shared/api/http/svws-api-error';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';
import { BatchSaveAbortedError } from './batch-save-aborted.error';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { PhotoFile } from '@/shared/types/photo-file.types';

function tile(fileName: string, assignedPersonId: number | null): PhotoTileViewModel {
  return {
    id: fileName,
    fileName,
    fileNameWithoutExtension: fileName.replace(/\.jpg$/, ''),
    previewUrl: 'blob:x',
    displayName: fileName,
    status: assignedPersonId === null ? 'unassigned' : 'assigned',
    assignedPersonId,
    isEdited: false,
  };
}

function files(...names: string[]): Map<string, PhotoFile> {
  return new Map(names.map((name) => [name, { fileName: name, blob: new Blob(['x']) }]));
}

function scaling(overrides: Partial<ImageScalingService> = {}): ImageScalingService {
  return {
    scaleToBase64: vi.fn().mockResolvedValue('BASE64'),
    ...overrides,
  } as unknown as ImageScalingService;
}

function api(
  patchFotosBatch = vi.fn().mockResolvedValue(undefined),
  chunkSize = BATCH_CHUNK_SIZE
): PersonFotoApi {
  return { patchFotosBatch, chunkSize } as unknown as PersonFotoApi;
}

describe('PhotoBatchSaveService.buildPatches', () => {
  it('baut je zugeordneter Kachel einen Patch mit skaliertem Base64-Foto', async () => {
    const scale = vi.fn().mockResolvedValue('BASE64');
    const service = new PhotoBatchSaveService(api(), scaling({ scaleToBase64: scale }));

    const { patches, errors } = await service.buildPatches([tile('a.jpg', 1)], files('a.jpg'), 400);

    expect(patches).toEqual([{ id: 1, foto: 'BASE64' }]);
    expect(errors.size).toBe(0);
    expect(scale).toHaveBeenCalledWith(expect.any(Blob), 400);
  });

  it('entkoppelt eine markierte Kachel zu foto=null (ohne Bilddatei/Skalierung)', async () => {
    const scale = vi.fn();
    const service = new PhotoBatchSaveService(api(), scaling({ scaleToBase64: scale }));
    const decoupled: PhotoTileViewModel = { ...tile('a.jpg', 1), markedForDeletion: true };

    const { patches, errors } = await service.buildPatches([decoupled], new Map(), 400);

    expect(patches).toEqual([{ id: 1, foto: null }]);
    expect(errors.size).toBe(0);
    expect(scale).not.toHaveBeenCalled();
  });

  it('überspringt unzugeordnete Kacheln ohne Fehler', async () => {
    const service = new PhotoBatchSaveService(api(), scaling());

    const { patches, errors } = await service.buildPatches([tile('a.jpg', null)], files('a.jpg'), 400);

    expect(patches).toEqual([]);
    expect(errors.size).toBe(0);
  });

  it('meldet einen Konflikt, wenn zwei Fotos denselben Schüler treffen', async () => {
    const service = new PhotoBatchSaveService(api(), scaling());

    const { patches, errors } = await service.buildPatches(
      [tile('a.jpg', 1), tile('b.jpg', 1), tile('c.jpg', 2)],
      files('a.jpg', 'b.jpg', 'c.jpg'),
      400
    );

    expect(patches).toEqual([{ id: 2, foto: 'BASE64' }]);
    expect([...errors.keys()]).toEqual(['a.jpg', 'b.jpg']);
    expect(errors.get('a.jpg')).toContain('demselben Schüler');
  });

  it('meldet eine verschwundene Bilddatei', async () => {
    const service = new PhotoBatchSaveService(api(), scaling());

    const { patches, errors } = await service.buildPatches([tile('a.jpg', 1)], new Map(), 400);

    expect(patches).toEqual([]);
    expect(errors.get('a.jpg')).toContain('nicht mehr gefunden');
  });

  it('meldet ein nicht skalierbares Bild und speichert die übrigen', async () => {
    const scale = vi.fn().mockRejectedValueOnce(new Error('kaputt')).mockResolvedValueOnce('BASE64');
    const service = new PhotoBatchSaveService(api(), scaling({ scaleToBase64: scale }));

    const { patches, errors } = await service.buildPatches(
      [tile('a.jpg', 1), tile('b.jpg', 2)],
      files('a.jpg', 'b.jpg'),
      400
    );

    expect(patches).toEqual([{ id: 2, foto: 'BASE64' }]);
    expect(errors.get('a.jpg')).toContain('skaliert');
  });
});

describe('PhotoBatchSaveService.toChunks', () => {
  const service = new PhotoBatchSaveService(api(), scaling());

  it('zerlegt in Blöcke fester Größe', () => {
    const patches = Array.from({ length: 3 }, (_, index) => ({ id: index, foto: 'x' }));

    expect(service.toChunks(patches, 2)).toHaveLength(2);
  });

  it('liefert für eine leere Liste keine Blöcke', () => {
    expect(service.toChunks([], BATCH_CHUNK_SIZE)).toEqual([]);
  });
});

describe('PhotoBatchSaveService.saveAll', () => {
  it('sendet die Patches in Blöcken und meldet den Fortschritt', async () => {
    const patchFotosBatch = vi.fn().mockResolvedValue(undefined);
    const service = new PhotoBatchSaveService(api(patchFotosBatch), scaling());
    const namen = Array.from({ length: BATCH_CHUNK_SIZE + 1 }, (_, index) => `${index}.jpg`);
    const tiles = namen.map((name, index) => tile(name, index + 1));
    const onProgress = vi.fn();

    const result = await service.saveAll(tiles, files(...namen), 400, onProgress);

    expect(patchFotosBatch).toHaveBeenCalledTimes(2);
    expect(result.saved).toBe(BATCH_CHUNK_SIZE + 1);
    expect(onProgress).toHaveBeenLastCalledWith(1);
  });

  it('ruft den Server gar nicht auf, wenn nichts zugeordnet ist', async () => {
    const patchFotosBatch = vi.fn();
    const service = new PhotoBatchSaveService(api(patchFotosBatch), scaling());

    const result = await service.saveAll([tile('a.jpg', null)], files('a.jpg'), 400);

    expect(patchFotosBatch).not.toHaveBeenCalled();
    expect(result).toEqual({ saved: 0, errors: new Map() });
  });

  it('reicht den Fehler des ersten abgelehnten Blocks unverändert durch', async () => {
    const patchFotosBatch = vi
      .fn()
      .mockRejectedValue(new SvwsApiError('PATCH /schueler/stammdaten', 409, 'zu groß'));
    const service = new PhotoBatchSaveService(api(patchFotosBatch), scaling());

    await expect(service.saveAll([tile('a.jpg', 1)], files('a.jpg'), 400)).rejects.toMatchObject({
      status: 409,
    });
  });

  it('bricht beim abgelehnten Block ab und nennt die bereits gespeicherten Fotos', async () => {
    const abgelehnt = new SvwsApiError('PATCH /schueler/stammdaten', 500, 'kaputt');
    const patchFotosBatch = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(abgelehnt)
      .mockResolvedValue(undefined);
    const service = new PhotoBatchSaveService(api(patchFotosBatch, 25), scaling());
    const namen = Array.from({ length: 60 }, (_, i) => `${i}.jpg`);
    const tiles = namen.map((name, i) => tile(name, i + 1));

    const fehler = await service.saveAll(tiles, files(...namen), 400).catch((e: unknown) => e);

    expect(patchFotosBatch).toHaveBeenCalledTimes(2);
    expect(patchFotosBatch.mock.calls[1]?.[0]).toHaveLength(25);
    expect(fehler).toBeInstanceOf(BatchSaveAbortedError);
    expect(fehler).toMatchObject({ savedCount: 25, cause: abgelehnt });
    // Wer schon auf dem Server steht, muss die Ansicht erfahren — sonst schreibt
    // ein zweiter Versuch dieselben Fotos noch einmal.
    expect((fehler as BatchSaveAbortedError).savedPersonIds).toEqual(
      tiles.slice(0, 25).map((t) => t.assignedPersonId)
    );
    expect(
      (fehler as BatchSaveAbortedError).describeWith((c) => new ApiErrorMessageService().toMessage(c))
    ).toBe(
      '25 Fotos wurden gespeichert, danach lehnte der Server ab: Auf dem SVWS-Server ist ein unerwarteter Fehler aufgetreten (500).'
    );
  });
});
