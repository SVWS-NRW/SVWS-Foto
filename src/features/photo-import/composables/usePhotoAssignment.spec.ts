import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePhotoAssignment } from './usePhotoAssignment';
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

const student: SchuelerListeEintrag = {
  id: 123,
  nachname: 'Mustermann',
  vorname: 'Max',
  geschlecht: 'd',
  geburtsdatum: '1995-03-12',
  idKlasse: 1,
  idJahrgang: 1,
  jahrgang: '05',
  status: 2,
  kurse: [],
};

function folder(overrides: Partial<FolderContents> = {}): FolderContents {
  return { directory: 'C:/fotos', fotos: [], bildimportTxt: null, metaXml: null, ...overrides };
}

describe('usePhotoAssignment', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('zählt zugeordnete und nicht zugeordnete Kacheln reaktiv', () => {
    const { unassignedCount, assignedCount, setTiles, assignManually } = usePhotoAssignment();
    setTiles([tile('123.jpg'), tile('999.jpg')]);

    expect(unassignedCount.value).toBe(2);

    assignManually('123.jpg', student);

    expect(assignedCount.value).toBe(1);
    expect(unassignedCount.value).toBe(1);
  });

  it('ordnet im Modus filenameId über den Dateinamen zu', () => {
    const { tiles, setTiles, runAutoMatch } = usePhotoAssignment();
    setTiles([tile('123.jpg')]);

    runAutoMatch('filenameId', [student], null);

    expect(tiles.value[0]?.assignedPersonId).toBe(123);
  });

  it('meldet eine fehlende Bildimport.txt als Hinweis', () => {
    const { setTiles, runAutoMatch, hint } = usePhotoAssignment();
    setTiles([tile('123.jpg')]);

    runAutoMatch('bildimportTxt', [student], folder({ bildimportTxt: null }));

    expect(hint.value).toContain('Bildimport.txt');
  });

  it('ordnet über eine vorhandene Bildimport.txt zu und meldet fehlerhafte Zeilen', () => {
    const { tiles, setTiles, runAutoMatch, hint } = usePhotoAssignment();
    setTiles([tile('IMAGE001.JPG')]);

    runAutoMatch(
      'bildimportTxt',
      [student],
      folder({ bildimportTxt: '123;Mustermann;Max;12.03.1995;5a;IMAGE001.JPG\nkaputt' })
    );

    expect(tiles.value[0]?.assignedPersonId).toBe(123);
    expect(hint.value).toContain('fehlerhaft');
  });

  it('hebt eine Zuordnung wieder auf', () => {
    const { tiles, setTiles, assignManually, unassign } = usePhotoAssignment();
    setTiles([tile('123.jpg')]);
    assignManually('123.jpg', student);

    unassign('123.jpg');

    expect(tiles.value[0]?.status).toBe('unassigned');
  });

  it('setzt beim Laden neuer Kacheln den Hinweis zurück', () => {
    const { setTiles, runAutoMatch, hint } = usePhotoAssignment();
    setTiles([tile('a.jpg')]);
    runAutoMatch('metaXml', [student], folder({ metaXml: null }));
    expect(hint.value).not.toBeNull();

    setTiles([tile('b.jpg')]);

    expect(hint.value).toBeNull();
  });
});

describe('usePhotoAssignment — Zuordnung folgt der Filterung', () => {
  beforeEach(() => setActivePinia(createPinia()));

  const anderer: SchuelerListeEintrag = { ...student, id: 999, nachname: 'Fremd', vorname: 'Frieda' };

  // Die Zuordnung ignorierte bisher die Filterung links und traf die ganze
  // Schule. Nach dem Schreiben blieben die Treffer außerhalb der Filterung
  // übrig und waren nicht zu erklären.
  it('ordnet nur Personen zu, die die Filterung zeigt', () => {
    const { tiles, setTiles, runAutoMatch } = usePhotoAssignment();
    setTiles([tile('123.jpg'), tile('999.jpg')]);

    runAutoMatch('filenameId', [student], null, [student, anderer]);

    expect(tiles.value.find((entry) => entry.id === '123.jpg')?.assignedPersonId).toBe(123);
    expect(tiles.value.find((entry) => entry.id === '999.jpg')?.assignedPersonId).toBeNull();
  });

  it('meldet, wie viele Fotos zu Personen außerhalb der Filterung gehören', () => {
    const { setTiles, runAutoMatch, hint } = usePhotoAssignment();
    setTiles([tile('123.jpg'), tile('999.jpg')]);

    runAutoMatch('filenameId', [student], null, [student, anderer]);

    expect(hint.value).toContain('1');
    expect(hint.value).toContain('Filterung');
  });

  it('schweigt, wenn alle Treffer in der Filterung liegen', () => {
    const { setTiles, runAutoMatch, hint } = usePhotoAssignment();
    setTiles([tile('123.jpg')]);

    runAutoMatch('filenameId', [student], null, [student, anderer]);

    expect(hint.value).toBeNull();
  });

  // Grundlage für den Schalter "Liste aus den geladenen Fotos aufbauen":
  // Wen die Fotos überhaupt meinen, unabhängig von der Filterung.
  it('nennt alle Personen, die die geladenen Fotos meinen', () => {
    const { setTiles, runAutoMatch, candidateIds } = usePhotoAssignment();
    setTiles([tile('123.jpg'), tile('999.jpg')]);

    runAutoMatch('filenameId', [student], null, [student, anderer]);

    expect([...candidateIds.value].sort((a, b) => a - b)).toEqual([123, 999]);
  });

  it('lässt die Kandidaten leer, wenn keine Gesamtliste übergeben wurde', () => {
    const { setTiles, runAutoMatch, candidateIds, hint } = usePhotoAssignment();
    setTiles([tile('123.jpg')]);

    runAutoMatch('filenameId', [student], null);

    expect(candidateIds.value.size).toBe(1);
    expect(hint.value).toBeNull();
  });
});
