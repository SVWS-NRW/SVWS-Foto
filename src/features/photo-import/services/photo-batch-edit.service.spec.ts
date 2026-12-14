import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { PhotoBatchEditService, type BatchCropper, type BatchTileAccess } from './photo-batch-edit.service';
import type { PhotoUprightService } from './photo-upright.service';
import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import { createPhotoEdit, WHOLE_IMAGE, type PhotoEdit, type Rotation } from '@/shared/types/photo-edit.types';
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

interface Aufbau {
  service: PhotoBatchEditService;
  applyEdit: Mock<(fileName: string, edit: PhotoEdit) => Promise<void>>;
  computeEditFor: Mock<BatchCropper['computeEditFor']>;
  gedreht: Blob;
}

function start(
  richtung: Rotation | 'portrait' | null = 'portrait',
  blobs = new Set(['a.jpg', 'b.jpg'])
): Aufbau {
  const gedreht = new Blob(['gedreht']);
  const applyEdit = vi.fn<(fileName: string, edit: PhotoEdit) => Promise<void>>(async () => undefined);
  const tiles: BatchTileAccess = {
    getOriginalBlob: (fileName) => (blobs.has(fileName) ? new Blob([fileName]) : null),
    getEdit: () => null,
    applyEdit,
  };
  const computeEditFor = vi.fn<BatchCropper['computeEditFor']>(
    async (_blob, aspectRatio, _style, rotation) => ({
      status: 'cropped',
      value: createPhotoEdit({ rotation, crop: zuschnitt, aspectRatio }),
    })
  );
  const renderRotated = vi.fn(async () => gedreht);
  const service = new PhotoBatchEditService({
    tiles,
    cropper: { computeEditFor },
    upright: { rotationFor: vi.fn(async () => richtung) } as unknown as PhotoUprightService,
    render: { renderRotated } as unknown as ImageRenderService,
  });
  return { service, applyEdit, computeEditFor, gedreht };
}

describe('PhotoBatchEditService.run', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('dreht auf und verwirft dabei einen alten Ausschnitt', async () => {
    const { service, applyEdit } = start(90);

    const result = await service.run([tile('a.jpg')], { upright: true, crop: false, style: 'passport' });

    expect(result.uprighted).toBe(1);
    expect(applyEdit).toHaveBeenCalledWith(
      'a.jpg',
      expect.objectContaining({ rotation: 90, fineRotation: 0, crop: WHOLE_IMAGE })
    );
  });

  it('schneidet nach dem Aufrichten auf dem gedrehten Bild zu und übernimmt einmal', async () => {
    const { service, applyEdit, computeEditFor, gedreht } = start(270);

    const result = await service.run([tile('a.jpg')], { upright: true, crop: true, style: 'portrait' });

    expect(result).toMatchObject({ uprighted: 1, cropped: 1 });
    expect(computeEditFor).toHaveBeenCalledWith(gedreht, 3 / 4, 'portrait', 270);
    expect(applyEdit).toHaveBeenCalledOnce();
    expect(applyEdit.mock.calls[0]?.[1]).toMatchObject({ rotation: 270, crop: zuschnitt });
  });

  it('zählt unklare Lagen und Fotos ohne Gesicht', async () => {
    const { service, computeEditFor, applyEdit } = start(null);
    computeEditFor.mockResolvedValue({ status: 'noFace' } as never);

    const result = await service.run([tile('a.jpg')], { upright: true, crop: true, style: 'passport' });

    expect(result).toMatchObject({ uprighted: 0, uprightUnknown: 1, cropped: 0, withoutFace: 1 });
    expect(applyEdit).not.toHaveBeenCalled();
  });

  it('vermerkt fehlende Bilder und Fehler je Datei und meldet den Fortschritt', async () => {
    const { service, computeEditFor } = start('portrait', new Set(['a.jpg', 'c.jpg']));
    computeEditFor.mockRejectedValueOnce(new Error('Canvas weg'));
    const werte: number[] = [];

    const result = await service.run(
      [tile('a.jpg'), tile('b.jpg'), tile('c.jpg')],
      { upright: false, crop: true, style: 'passport' },
      (value) => werte.push(value)
    );

    expect([...result.errors.keys()]).toEqual(['a.jpg', 'b.jpg']);
    expect(result.cropped).toBe(1);
    expect(werte).toEqual([1 / 3, 2 / 3, 1]);
  });

  it('beschränkt den Lauf auf die übergebenen Kacheln', async () => {
    const { service, applyEdit } = start();

    await service.run([tile('a.jpg'), tile('b.jpg')], {
      upright: false,
      crop: true,
      style: 'passport',
      tileIds: ['b.jpg'],
    });

    expect(applyEdit.mock.calls.map((call) => call[0])).toEqual(['b.jpg']);
  });
});
