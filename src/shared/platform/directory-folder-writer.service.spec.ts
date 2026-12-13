import { describe, expect, it } from 'vitest';
import { DirectoryFolderWriter } from './directory-folder-writer.service';

describe('DirectoryFolderWriter', () => {
  it('lehnt einen leeren Pfad ab', async () => {
    const writer = new DirectoryFolderWriter({} as FileSystemDirectoryHandle);
    await expect(writer.writeFile('/', new Blob())).rejects.toThrow('Leerer Dateipfad');
    await expect(writer.finish()).resolves.toBeUndefined();
  });

  it('nennt den Ordnernamen und listet nur Dateien der obersten Ebene', async () => {
    const root = {
      name: 'Ziel',
      async *values() {
        yield { kind: 'file', name: 'a.jpg' };
        yield { kind: 'directory', name: 'unter' };
        yield { kind: 'file', name: 'b.jpg' };
      },
    } as unknown as FileSystemDirectoryHandle;
    const writer = new DirectoryFolderWriter(root);

    expect(writer.name).toBe('Ziel');
    await expect(writer.existingNames()).resolves.toEqual(['a.jpg', 'b.jpg']);
  });
});
