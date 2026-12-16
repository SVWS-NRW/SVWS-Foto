import { describe, it, expect, vi } from 'vitest';
import { BatchResizeService } from './batch-resize.service';
import { ImageScalingService } from '@/shared/services/image-scaling.service';
import { PhotoFolderReaderService } from '@/shared/services/photo-folder-reader.service';
import type { FolderWriter, PickedFolder } from '@/shared/platform/platform.types';
import type { FolderContents } from '@/shared/services/photo-folder-reader.service';

function reader(fotos: string[] = []): PhotoFolderReaderService {
  const service = new PhotoFolderReaderService();
  const contents: FolderContents = {
    directory: 'quelle',
    fotos: fotos.map((fileName) => ({ fileName, blob: new Blob(['x']) })),
    bildimportTxt: null,
    metaXml: null,
  };
  vi.spyOn(service, 'buildFromFiles').mockResolvedValue(contents);
  return service;
}

const quelle: PickedFolder = { name: 'quelle', files: [] };

function writer(): FolderWriter & { writeFile: ReturnType<typeof vi.fn>; finish: ReturnType<typeof vi.fn> } {
  return {
    name: 'ziel',
    existingNames: vi.fn().mockResolvedValue([]),
    writeFile: vi.fn().mockResolvedValue(undefined),
    finish: vi.fn().mockResolvedValue(undefined),
  };
}

function scaling(scaleToBase64 = vi.fn().mockResolvedValue('QUJD')): ImageScalingService {
  const service = new ImageScalingService();
  vi.spyOn(service, 'scaleToBase64').mockImplementation(scaleToBase64);
  return service;
}

describe('BatchResizeService.plan', () => {
  const service = new BatchResizeService(scaling(), reader());

  it('berücksichtigt nur Bilddateien und sortiert sie', () => {
    const plan = service.plan(['b.jpg', 'a.jpg', 'notizen.txt'], []);

    expect(plan.sourceFiles).toEqual(['a.jpg', 'b.jpg']);
  });

  it('meldet vorhandene Zieldateien als Konflikt statt sie zu löschen', () => {
    const plan = service.plan(['a.jpg', 'b.jpg'], ['A.JPG']);

    expect(plan.konflikte).toEqual(['a.jpg']);
  });

  it('meldet keine Konflikte bei leerem Zielverzeichnis', () => {
    expect(service.plan(['a.jpg'], []).konflikte).toEqual([]);
  });
});

describe('BatchResizeService.targetNames', () => {
  const service = new BatchResizeService(scaling(), reader());

  it('schreibt PNG-Quellen unter der Endung .jpg, ohne eine andere Datei zu treffen', () => {
    const ziele = service.targetNames(['a.jpg', 'a.png', 'b.PNG']);

    expect([...ziele.values()]).toEqual(['a.jpg', 'a_png.jpg', 'b.jpg']);
  });

  it('meldet den Konflikt am Zielnamen', () => {
    expect(service.plan(['b.png'], ['B.jpg']).konflikte).toEqual(['b.jpg']);
  });
});

describe('BatchResizeService.toBytes', () => {
  it('dekodiert Base64 in Bytes', () => {
    const service = new BatchResizeService(scaling(), reader());

    expect(Array.from(service.toBytes('QUJD'))).toEqual([65, 66, 67]);
  });
});

describe('BatchResizeService.run', () => {
  it('schreibt jede verkleinerte Datei ins Schreibziel und schließt es ab', async () => {
    const target = writer();
    const service = new BatchResizeService(scaling(), reader(['a.jpg', 'b.jpg']));
    const onProgress = vi.fn();

    const result = await service.run(quelle, target, 400, onProgress);

    expect(target.writeFile).toHaveBeenCalledTimes(2);
    expect(target.writeFile).toHaveBeenCalledWith('a.jpg', expect.any(Blob));
    expect(target.finish).toHaveBeenCalledOnce();
    expect(result).toEqual({ resized: 2, errors: new Map() });
    expect(onProgress).toHaveBeenLastCalledWith(1);
  });

  it('überspringt eine fehlerhafte Datei und verarbeitet die übrigen', async () => {
    const target = writer();
    const scale = vi.fn().mockRejectedValueOnce(new Error('kaputt')).mockResolvedValueOnce('QUJD');
    const service = new BatchResizeService(scaling(scale), reader(['a.jpg', 'b.jpg']));

    const result = await service.run(quelle, target, 400);

    expect(result.resized).toBe(1);
    expect(result.errors.get('a.jpg')).toContain('nicht verkleinert');
    expect(target.finish).toHaveBeenCalledOnce();
  });

  it('schließt das Ziel auch dann ab, wenn ein späterer Schritt unerwartet scheitert', async () => {
    const target = writer();
    const service = new BatchResizeService(scaling(), reader(['a.jpg', 'b.jpg']));

    await expect(
      service.run(quelle, target, 400, () => {
        throw new Error('Anzeige kaputt');
      })
    ).rejects.toThrow('Anzeige kaputt');

    expect(target.writeFile).toHaveBeenCalledWith('a.jpg', expect.any(Blob));
    expect(target.finish).toHaveBeenCalledOnce();
  });
});
