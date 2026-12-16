import { unzipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserFilesService } from './browser-files.service';

interface Download {
  readonly fileName: string;
  readonly blob: Blob;
}

const globals = globalThis as Record<string, unknown>;

/** Fängt Downloads ab: Anker-Klick + Objekt-URL. */
function captureDownloads(): Download[] {
  const downloads: Download[] = [];
  const blobs = new Map<string, Blob>();
  let counter = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    const url = `blob:test/${counter++}`;
    blobs.set(url, blob);
    return url;
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push({ fileName: this.download, blob: blobs.get(this.href) as Blob });
  });
  return downloads;
}

/** Verzeichnis-Attrappe, die Schreibzugriffe in einer flachen Map sammelt. */
function fakeWritableDirectory(written: Map<string, Blob>, prefix = ''): FileSystemDirectoryHandle {
  return {
    name: 'ziel',
    getDirectoryHandle: async (name: string) => fakeWritableDirectory(written, `${prefix}${name}/`),
    getFileHandle: async (name: string) => ({
      createWritable: async () => ({
        write: async (data: Blob) => void written.set(`${prefix}${name}`, data),
        close: async () => undefined,
      }),
    }),
  } as unknown as FileSystemDirectoryHandle;
}

function fakeReadableDirectory(files: File[]): FileSystemDirectoryHandle {
  return {
    name: 'fotos',
    async *values() {
      for (const file of files) {
        yield { kind: 'file', getFile: async (): Promise<File> => file };
      }
      yield { kind: 'directory' };
    },
  } as unknown as FileSystemDirectoryHandle;
}

const abortError = (): DOMException => new DOMException('abgebrochen', 'AbortError');

describe('BrowserFilesService', () => {
  const service = new BrowserFilesService();

  beforeEach(() => {
    delete globals.showDirectoryPicker;
    delete globals.showSaveFilePicker;
  });

  afterEach(() => {
    delete globals.showDirectoryPicker;
    delete globals.showSaveFilePicker;
    vi.restoreAllMocks();
  });

  describe('openFolderWriter', () => {
    it('schreibt über showDirectoryPicker, Unterpfade in Unterordner', async () => {
      const written = new Map<string, Blob>();
      globals.showDirectoryPicker = vi.fn(async () => fakeWritableDirectory(written));

      const writer = await service.openFolderWriter('export');
      const data = new Blob(['x']);
      await writer?.writeFile('a/b.jpg', data);
      await writer?.finish();

      expect(globals.showDirectoryPicker).toHaveBeenCalledWith({ mode: 'readwrite' });
      expect([...written.keys()]).toEqual(['a/b.jpg']);
      expect(written.get('a/b.jpg')).toBe(data);
    });

    it('liefert ohne showDirectoryPicker einen ZIP-Writer mit genau einem Download', async () => {
      const downloads = captureDownloads();
      const writer = await service.openFolderWriter('Klasse 5a');
      const first = new Uint8Array([1, 2, 3, 255, 0]);
      const second = new Uint8Array([9, 8, 7]);

      await writer?.writeFile('a/eins.jpg', new Blob([first]));
      await writer?.writeFile('zwei.dat', new Blob([second]));
      expect(downloads).toHaveLength(0);
      await writer?.finish();

      expect(downloads).toHaveLength(1);
      const [download] = downloads;
      expect(download?.fileName).toBe('Klasse 5a.zip');
      const entries = unzipSync(new Uint8Array(await (download as Download).blob.arrayBuffer()));
      expect(Object.keys(entries).sort()).toEqual(['a/eins.jpg', 'zwei.dat']);
      expect(entries['a/eins.jpg']).toEqual(first);
      expect(entries['zwei.dat']).toEqual(second);
    });

    it('gibt bei AbortError null zurück', async () => {
      globals.showDirectoryPicker = vi.fn(async () => {
        throw abortError();
      });
      await expect(service.openFolderWriter('export')).resolves.toBeNull();
    });

    it('reicht andere Fehler weiter', async () => {
      globals.showDirectoryPicker = vi.fn(async () => {
        throw new Error('kaputt');
      });
      await expect(service.openFolderWriter('export')).rejects.toThrow('kaputt');
    });
  });

  describe('saveFile', () => {
    it('lädt ohne showSaveFilePicker unter dem Vorschlagsnamen herunter', async () => {
      const downloads = captureDownloads();
      const data = new Blob(['inhalt']);

      await expect(service.saveFile('bericht.csv', data)).resolves.toBe(true);

      expect(downloads).toEqual([{ fileName: 'bericht.csv', blob: data }]);
    });

    it('schreibt mit showSaveFilePicker in die gewählte Datei', async () => {
      const write = vi.fn(async () => undefined);
      globals.showSaveFilePicker = vi.fn(async () => ({
        createWritable: async (): Promise<unknown> => ({
          write,
          close: async (): Promise<void> => undefined,
        }),
      }));
      const data = new Blob(['inhalt']);

      await expect(service.saveFile('bericht.csv', data)).resolves.toBe(true);

      expect(globals.showSaveFilePicker).toHaveBeenCalledWith({ suggestedName: 'bericht.csv' });
      expect(write).toHaveBeenCalledWith(data);
    });

    it('gibt bei AbortError false zurück', async () => {
      globals.showSaveFilePicker = vi.fn(async () => {
        throw abortError();
      });
      await expect(service.saveFile('x.csv', new Blob())).resolves.toBe(false);
    });

    it('reicht andere Fehler weiter', async () => {
      globals.showSaveFilePicker = vi.fn(async () => {
        throw new Error('kaputt');
      });
      await expect(service.saveFile('x.csv', new Blob())).rejects.toThrow('kaputt');
    });
  });

  describe('pickPhotoFolder', () => {
    it('liefert alle Dateien der obersten Ebene ungefiltert', async () => {
      const names = ['a.jpg', 'B.JPEG', 'meta.xml', 'Bildimport.txt', 'd.gif'];
      globals.showDirectoryPicker = vi.fn(async () =>
        fakeReadableDirectory(names.map((name) => new File(['x'], name)))
      );

      const folder = await service.pickPhotoFolder();

      expect(folder?.name).toBe('fotos');
      expect(folder?.files.map((file) => file.name)).toEqual(names);
    });

    it('gibt bei AbortError null zurück', async () => {
      globals.showDirectoryPicker = vi.fn(async () => {
        throw abortError();
      });
      await expect(service.pickPhotoFolder()).resolves.toBeNull();
    });

    it('reicht andere Fehler weiter', async () => {
      globals.showDirectoryPicker = vi.fn(async () => {
        throw new Error('kaputt');
      });
      await expect(service.pickPhotoFolder()).rejects.toThrow('kaputt');
    });

    it('nutzt ohne API das Ordner-Eingabefeld, ungefiltert und nur oberste Ebene', async () => {
      const inFolder = (name: string, path: string): File => {
        const file = new File(['x'], name);
        Object.defineProperty(file, 'webkitRelativePath', { value: path });
        return file;
      };
      const files = [
        inFolder('a.jpg', 'fotos/a.jpg'),
        inFolder('meta.xml', 'fotos/meta.xml'),
        inFolder('tief.jpg', 'fotos/unter/tief.jpg'),
      ];
      vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) {
        // Firefox verliert das Ergebnis eines losgelösten Eingabefelds.
        expect(this.isConnected).toBe(true);
        Object.defineProperty(this, 'files', { value: files });
        this.dispatchEvent(new Event('change'));
      });

      const folder = await service.pickPhotoFolder();

      expect(folder?.name).toBe('fotos');
      expect(folder?.files.map((file) => file.name)).toEqual(['a.jpg', 'meta.xml']);
    });

    it('gibt beim Abbruch des Eingabefelds null zurück', async () => {
      vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) {
        this.dispatchEvent(new Event('cancel'));
      });
      await expect(service.pickPhotoFolder()).resolves.toBeNull();
    });
  });
});
