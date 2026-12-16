import { describe, it, expect, vi } from 'vitest';
import { PhotoFolderReaderService } from '@/shared/services/photo-folder-reader.service';
import type { PickedFolder, PlatformFiles } from '@/shared/platform/platform.types';

function file(name: string, contents = 'x'): File {
  return new File([contents], name, { type: 'application/octet-stream' });
}

function platformWith(picked: PickedFolder | null): PlatformFiles {
  return {
    pickPhotoFolder: vi.fn().mockResolvedValue(picked),
    openFolderWriter: vi.fn(),
    saveFile: vi.fn(),
  };
}

describe('PhotoFolderReaderService', () => {
  const service = new PhotoFolderReaderService(platformWith(null));

  describe('isSupportedImage', () => {
    it.each([['foto.jpg'], ['FOTO.JPG'], ['foto.jpeg'], ['a.b.jpg'], ['foto.png'], ['FOTO.PNG']])(
      'erkennt %s als Bild',
      (name) => {
        expect(service.isSupportedImage(name)).toBe(true);
      }
    );

    it.each([['meta.xml'], ['Bildimport.txt'], ['foto.heic'], ['jpg'], ['foto.jpg.bak']])(
      'erkennt %s nicht als Bild',
      (name) => {
        expect(service.isSupportedImage(name)).toBe(false);
      }
    );
  });

  describe('sortByFileName', () => {
    it('sortiert Zahlen in Dateinamen natürlich', () => {
      expect(service.sortByFileName(['IMG10.jpg', 'IMG2.jpg', 'IMG1.jpg'])).toEqual([
        'IMG1.jpg',
        'IMG2.jpg',
        'IMG10.jpg',
      ]);
    });

    it('sortiert die Eingabeliste nicht in-place', () => {
      const input = ['b.jpg', 'a.jpg'];

      service.sortByFileName(input);

      expect(input).toEqual(['b.jpg', 'a.jpg']);
    });
  });

  describe('findFile', () => {
    it('findet die Begleitdatei unabhängig von der Schreibweise', () => {
      expect(service.findFile(['a.jpg', 'BILDIMPORT.TXT'], 'Bildimport.txt')).toBe('BILDIMPORT.TXT');
    });

    it('liefert null, wenn die Datei fehlt', () => {
      expect(service.findFile(['a.jpg'], 'meta.xml')).toBeNull();
    });
  });

  describe('buildFromFiles', () => {
    it('wählt nur Bilddateien aus und sortiert sie natürlich', async () => {
      const contents = await service.buildFromFiles([file('IMG10.jpg'), file('IMG2.jpg'), file('notiz.txt')]);

      expect(contents.fotos.map((foto) => foto.fileName)).toEqual(['IMG2.jpg', 'IMG10.jpg']);
      expect(contents.fotos[0]?.blob).toBeInstanceOf(Blob);
    });

    it('liest Bildimport.txt und meta.xml aus den Dateien', async () => {
      const contents = await service.buildFromFiles([
        file('a.jpg'),
        file('Bildimport.txt', '123;A;B;;5a;a.jpg'),
        file('meta.xml', '<fotos/>'),
      ]);

      expect(contents.bildimportTxt).toBe('123;A;B;;5a;a.jpg');
      expect(contents.metaXml).toBe('<fotos/>');
    });

    it('liefert null-Begleitdateien, wenn keine vorhanden sind', async () => {
      const contents = await service.buildFromFiles([file('a.jpg')]);

      expect(contents.bildimportTxt).toBeNull();
      expect(contents.metaXml).toBeNull();
    });
  });

  describe('openFolder', () => {
    it('liest den vom Adapter gewählten Ordner und filtert nur die Bilder', async () => {
      const platform = platformWith({
        name: 'Klasse5a',
        files: [file('IMG2.jpg'), file('notiz.txt'), file('IMG1.jpg'), file('Bildimport.txt', 'ID;...')],
      });

      const contents = await new PhotoFolderReaderService(platform).openFolder();

      expect(contents?.directory).toBe('Klasse5a');
      expect(contents?.fotos.map((foto) => foto.fileName)).toEqual(['IMG1.jpg', 'IMG2.jpg']);
      expect(contents?.bildimportTxt).toBe('ID;...');
      expect(contents?.metaXml).toBeNull();
    });

    it('liefert null, wenn der Anwender abbricht', async () => {
      await expect(new PhotoFolderReaderService(platformWith(null)).openFolder()).resolves.toBeNull();
    });
  });
});
