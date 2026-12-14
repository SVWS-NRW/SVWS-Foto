import { unzipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ZipFolderWriter } from './zip-folder-writer.service';

describe('ZipFolderWriter', () => {
  afterEach(() => vi.restoreAllMocks());

  it('startet erst in finish() genau einen Download mit byte-gleichem Inhalt', async () => {
    let captured: Blob | null = null;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      captured = blob;
      return 'blob:test';
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const bytes = new Uint8Array([0, 1, 2, 250, 255]);

    const writer = new ZipFolderWriter('export');
    await writer.writeFile('ordner/datei.jpg', new Blob([bytes]));
    expect(click).not.toHaveBeenCalled();
    await writer.finish();

    expect(click).toHaveBeenCalledTimes(1);
    const entries = unzipSync(new Uint8Array(await (captured as unknown as Blob).arrayBuffer()));
    expect(entries['ordner/datei.jpg']).toEqual(bytes);
  });

  it('nennt das Archiv als Namen und hat keinen Bestand', async () => {
    const writer = new ZipFolderWriter('export');

    expect(writer.name).toBe('export.zip');
    await expect(writer.existingNames()).resolves.toEqual([]);
  });

  it('ist wiederverwendbar: zwei Läufe ergeben zwei Downloads mit je eigenen Dateien', async () => {
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return 'blob:test';
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const writer = new ZipFolderWriter('export');

    await writer.writeFile('a.jpg', new Blob([new Uint8Array([1])]));
    await writer.finish();
    await writer.writeFile('b.jpg', new Blob([new Uint8Array([2])]));
    await writer.finish();

    expect(click).toHaveBeenCalledTimes(2);
    const first = unzipSync(new Uint8Array(await blobs[0]!.arrayBuffer()));
    const second = unzipSync(new Uint8Array(await blobs[1]!.arrayBuffer()));
    expect(Object.keys(first)).toEqual(['a.jpg']);
    expect(Object.keys(second)).toEqual(['b.jpg']);
  });
});
