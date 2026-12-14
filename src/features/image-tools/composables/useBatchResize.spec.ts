import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useBatchResize } from './useBatchResize';
import { BatchResizeService } from '../services/batch-resize.service';
import type { FolderWriter, PickedFolder, PlatformFiles } from '@/shared/platform/platform.types';

let platform: PlatformFiles;
vi.mock('@/shared/platform/platform', () => ({ getPlatformFiles: () => platform }));

const quelle: PickedFolder = {
  name: 'Quelle',
  files: [new File(['x'], 'a.jpg'), new File(['x'], 'B.JPG'), new File(['x'], 'notiz.txt')],
};

function writer(existing: string[] = []): FolderWriter {
  return {
    name: 'Ziel',
    existingNames: vi.fn().mockResolvedValue(existing),
    writeFile: vi.fn().mockResolvedValue(undefined),
    finish: vi.fn().mockResolvedValue(undefined),
  };
}

function service(): BatchResizeService {
  const s = new BatchResizeService();
  vi.spyOn(s, 'run').mockResolvedValue({ resized: 2, errors: new Map() });
  return s;
}

describe('useBatchResize', () => {
  beforeEach(() => {
    platform = {
      pickPhotoFolder: vi.fn().mockResolvedValue(quelle),
      openFolderWriter: vi.fn().mockResolvedValue(writer(['A.jpg'])),
      saveFile: vi.fn(),
    };
  });

  it('zeigt Namen und zählt Bilder; meldet vorhandene Zieldateien als Konflikt', async () => {
    const batch = useBatchResize(service());

    await batch.chooseFolder('source');
    await batch.chooseFolder('target');

    expect(batch.sourceFolder.value).toBe('Quelle');
    expect(batch.targetFolder.value).toBe('Ziel');
    expect(batch.count.value).toBe(2);
    expect(batch.konflikte.value).toEqual(['a.jpg']);
  });

  it('behält das Ziel über mehrere Läufe und verwirft es mit reset', async () => {
    const s = service();
    const batch = useBatchResize(s);
    await batch.chooseFolder('source');
    await batch.chooseFolder('target');

    await batch.run(400);
    await batch.run(400);

    expect(s.run).toHaveBeenCalledTimes(2);
    expect(batch.targetFolder.value).toBe('Ziel');
    batch.reset();
    expect(batch.targetFolder.value).toBeNull();
    await batch.run(400);
    expect(s.run).toHaveBeenCalledTimes(2);
  });

  it('ändert bei abgebrochener Auswahl nichts', async () => {
    platform.pickPhotoFolder = vi.fn().mockResolvedValue(null);
    const batch = useBatchResize(service());

    await batch.chooseFolder('source');

    expect(batch.sourceFolder.value).toBeNull();
  });
});
