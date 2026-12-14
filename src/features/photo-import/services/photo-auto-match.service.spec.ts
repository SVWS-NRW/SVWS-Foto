import { describe, it, expect } from 'vitest';
import { PhotoAutoMatchService } from './photo-auto-match.service';
import type { MetaXmlParserService } from './meta-xml-parser.service';
import type { FolderContents } from '@/shared/services/photo-folder-reader.service';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { SchuelerListeEintrag } from '@/shared/types/domain.types';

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

function person(id: number, nachname: string, vorname: string): SchuelerListeEintrag {
  return {
    id,
    nachname,
    vorname,
    geschlecht: 'd',
    geburtsdatum: null,
    idKlasse: 1,
    idJahrgang: 1,
    jahrgang: '05',
    status: 2,
    kurse: [],
  };
}

function folder(overrides: Partial<FolderContents> = {}): FolderContents {
  return { directory: 'C:/fotos', fotos: [], bildimportTxt: null, metaXml: null, ...overrides };
}

const bea = person(1, 'Beurlaubt', 'Bea');
const kai = person(2, 'Kreativ', 'Kai');
const service = new PhotoAutoMatchService();

describe('PhotoAutoMatchService.apply', () => {
  it('lässt die Kacheln im manuellen Modus unverändert', () => {
    const tiles = [tile('1.jpg')];

    const result = service.apply('manual', tiles, [bea], null);

    expect(result.tiles).toEqual(tiles);
    expect(result.tiles).not.toBe(tiles);
    expect(result.hint).toBeNull();
  });

  it('meldet eine fehlende Bildimport.txt bzw. meta.xml', () => {
    expect(service.apply('bildimportTxt', [], [bea], folder()).hint).toContain('Bildimport.txt');
    expect(service.apply('metaXml', [], [bea], null).hint).toContain('meta.xml');
  });

  it('meldet eine unlesbare meta.xml, statt abzubrechen', () => {
    const broken = {
      parse: () => {
        throw new Error('kaputt');
      },
    } as unknown as MetaXmlParserService;
    const withBrokenParser = new PhotoAutoMatchService(undefined, undefined, broken);

    expect(withBrokenParser.apply('metaXml', [], [bea], folder({ metaXml: '<x/>' })).hint).toBe(
      'Die Datei meta.xml konnte nicht gelesen werden.'
    );
  });
});

describe('PhotoAutoMatchService.visiblePersons', () => {
  it('beschränkt auf die sichtbaren Kennungen, ohne Angabe gilt die ganze Liste', () => {
    expect(service.visiblePersons([bea, kai], [2])).toEqual([kai]);
    expect(service.visiblePersons([bea, kai], undefined)).toEqual([bea, kai]);
  });
});

describe('PhotoAutoMatchService.run', () => {
  it('ordnet nur sichtbare Personen zu und nennt alle Kandidaten', () => {
    const result = service.run('filenameId', [tile('1.jpg'), tile('2.jpg')], [bea], null, [bea, kai]);

    expect(result.tiles.map((t) => t.assignedPersonId)).toEqual([1, null]);
    expect(result.candidateIds).toEqual([1, 2]);
    expect(result.hint).toBe(
      '1 Foto(s) gehören zu Personen außerhalb der Filterung und wurden nicht zugeordnet.'
    );
  });

  it('verbindet den Hinweis der Strategie mit dem „außerhalb“-Hinweis', () => {
    const txt = '2;Kreativ;Kai;01.01.2010;5a;2.jpg\nkaputte Zeile\n';

    const result = service.run('bildimportTxt', [tile('2.jpg')], [bea], folder({ bildimportTxt: txt }), [
      bea,
      kai,
    ]);

    expect(result.hint).toBe(
      '1 Zeile(n) der Bildimport.txt waren fehlerhaft. ' +
        '1 Foto(s) gehören zu Personen außerhalb der Filterung und wurden nicht zugeordnet.'
    );
  });

  it('schweigt, wenn alle Treffer sichtbar sind', () => {
    expect(service.run('filenameId', [tile('1.jpg')], [bea], null, [bea, kai]).hint).toBeNull();
  });
});
