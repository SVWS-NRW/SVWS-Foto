import { describe, it, expect } from 'vitest';
import { PhotoMatchingService } from './photo-matching.service';
import type { SchuelerListeEintrag } from '@/shared/types/domain.types';
import type { BildimportEintrag, MetaXmlEintrag } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

function student(overrides: Partial<SchuelerListeEintrag> = {}): SchuelerListeEintrag {
  return {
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
    ...overrides,
  };
}

function tile(fileName: string): PhotoTileViewModel {
  const [name] = fileName.split('.');
  return {
    id: fileName,
    fileName,
    fileNameWithoutExtension: name ?? fileName,
    previewUrl: 'blob:x',
    displayName: fileName,
    status: 'unassigned',
    assignedPersonId: null,
    isEdited: false,
  };
}

const service = new PhotoMatchingService();

describe('PhotoMatchingService.matchByFilename', () => {
  const students = [student()];

  it('ordnet eine Kachel zu, wenn der Dateiname der Schüler-ID entspricht', () => {
    const result = service.matchByFilename([tile('123.jpg')], students);

    expect(result[0]?.status).toBe('assigned');
    expect(result[0]?.assignedPersonId).toBe(123);
    expect(result[0]?.displayName).toBe('Mustermann, Max');
  });

  it('lässt eine Kachel unzugeordnet, wenn keine passende ID existiert', () => {
    const result = service.matchByFilename([tile('999.jpg')], students);

    expect(result[0]?.status).toBe('unassigned');
    expect(result[0]?.assignedPersonId).toBeNull();
  });

  it('mutiert die Eingabekacheln nicht', () => {
    const tiles = [tile('123.jpg')];

    service.matchByFilename(tiles, students);

    expect(tiles[0]?.status).toBe('unassigned');
  });
});

describe('PhotoMatchingService.matchByBildimportListe', () => {
  const students = [student({ id: 123 }), student({ id: 125, nachname: 'Musterfrau', vorname: 'Johanna' })];
  const entry = (overrides: Partial<BildimportEintrag> = {}): BildimportEintrag => ({
    id: 123,
    nachname: 'Mustermann',
    vorname: 'Max',
    geburtsdatum: '1995-03-12',
    klasse: '5a',
    dateiname: 'IMAGE001.JPG',
    ...overrides,
  });

  it('ordnet über die ID-Spalte zu und vergleicht den Dateinamen ohne Beachtung der Groß-/Kleinschreibung', () => {
    const result = service.matchByBildimportListe([tile('image001.jpg')], [entry()], students);

    expect(result[0]?.assignedPersonId).toBe(123);
  });

  it('ordnet nicht zu, wenn der Nachname in der Datei vom SVWS-Datensatz abweicht', () => {
    const result = service.matchByBildimportListe(
      [tile('IMAGE001.JPG')],
      [entry({ nachname: 'Falsch' })],
      students
    );

    expect(result[0]?.status).toBe('unassigned');
  });

  it('ordnet zu, wenn die Datei keinen Nachnamen zur Prüfung enthält', () => {
    const result = service.matchByBildimportListe(
      [tile('IMAGE001.JPG')],
      [entry({ nachname: '' })],
      students
    );

    expect(result[0]?.assignedPersonId).toBe(123);
  });

  it('ordnet nicht zu, wenn die ID in SVWS unbekannt ist', () => {
    const result = service.matchByBildimportListe([tile('IMAGE001.JPG')], [entry({ id: 999 })], students);

    expect(result[0]?.status).toBe('unassigned');
  });

  it('ordnet nicht zu, wenn kein Eintrag zum Dateinamen existiert', () => {
    const result = service.matchByBildimportListe([tile('FREMD.JPG')], [entry()], students);

    expect(result[0]?.status).toBe('unassigned');
  });

  it('verwirft mehrdeutige Dateinamen vollständig', () => {
    const entries = [entry(), entry({ id: 125, nachname: 'Musterfrau' })];

    const result = service.matchByBildimportListe([tile('IMAGE001.JPG')], entries, students);

    expect(result[0]?.status).toBe('unassigned');
  });
});

describe('PhotoMatchingService.matchByMetaXml', () => {
  const students = [student()];
  const entry = (overrides: Partial<MetaXmlEintrag> = {}): MetaXmlEintrag => ({
    nachname: 'Mustermann',
    vorname: 'Max',
    geburtsdatum: '1995-03-12',
    dateiname: 'IMAGE001.JPG',
    ...overrides,
  });

  it('ordnet über Nachname + Vorname + Geburtsdatum zu', () => {
    const result = service.matchByMetaXml([tile('IMAGE001.JPG')], [entry()], students);

    expect(result[0]?.assignedPersonId).toBe(123);
  });

  it('ignoriert Groß-/Kleinschreibung und Leerraum im Namen', () => {
    const result = service.matchByMetaXml(
      [tile('IMAGE001.JPG')],
      [entry({ nachname: '  MUSTERMANN ' })],
      students
    );

    expect(result[0]?.assignedPersonId).toBe(123);
  });

  it('ordnet nicht zu, wenn das Geburtsdatum abweicht', () => {
    const result = service.matchByMetaXml(
      [tile('IMAGE001.JPG')],
      [entry({ geburtsdatum: '1995-03-13' })],
      students
    );

    expect(result[0]?.status).toBe('unassigned');
  });

  it('ordnet nicht zu, wenn der Vorname abweicht', () => {
    const result = service.matchByMetaXml([tile('IMAGE001.JPG')], [entry({ vorname: 'Tim' })], students);

    expect(result[0]?.status).toBe('unassigned');
  });

  it('ordnet nicht zu, wenn zwei Schüler denselben Schlüssel haben (Mehrdeutigkeit)', () => {
    const zwillinge = [student({ id: 1 }), student({ id: 2 })];

    const result = service.matchByMetaXml([tile('IMAGE001.JPG')], [entry()], zwillinge);

    expect(result[0]?.status).toBe('unassigned');
  });

  it('ordnet nicht zu, wenn kein Datensatz zum Dateinamen existiert', () => {
    const result = service.matchByMetaXml([tile('FREMD.JPG')], [entry()], students);

    expect(result[0]?.status).toBe('unassigned');
  });
});

describe('PhotoMatchingService Unicode-Normalisierung', () => {
  // macOS und viele ZIP-Programme liefern Umlaute zerlegt (NFD: „u“ + Trema),
  // SVWS und Textdateien zusammengesetzt (NFC). Beides muss sich finden.
  const nfd = (text: string): string => text.normalize('NFD');
  const muehlrad = student({ id: 7, nachname: 'Mühlrad', vorname: 'Max' });

  it('ordnet einen NFD-Dateinamen über die Bildimport.txt zu', () => {
    const fileName = nfd('Mühlrad_Max.jpg');
    expect(fileName).not.toBe('Mühlrad_Max.jpg');
    const entry: BildimportEintrag = {
      id: 7,
      nachname: 'Mühlrad',
      vorname: 'Max',
      geburtsdatum: '1995-03-12',
      klasse: '5a',
      dateiname: 'Mühlrad_Max.jpg',
    };

    const result = service.matchByBildimportListe([tile(fileName)], [entry], [muehlrad]);

    expect(result[0]?.assignedPersonId).toBe(7);
  });

  it('prüft den Nachnamen der Bildimport.txt unabhängig von der Unicode-Form', () => {
    const entry: BildimportEintrag = {
      id: 7,
      nachname: nfd('Mühlrad'),
      vorname: 'Max',
      geburtsdatum: '1995-03-12',
      klasse: '5a',
      dateiname: 'IMAGE001.JPG',
    };

    const result = service.matchByBildimportListe([tile('IMAGE001.JPG')], [entry], [muehlrad]);

    expect(result[0]?.assignedPersonId).toBe(7);
  });

  it('ordnet über die meta.xml zu, wenn Dateiname und Name in NFD vorliegen', () => {
    const entry: MetaXmlEintrag = {
      nachname: nfd('Mühlrad'),
      vorname: 'Max',
      geburtsdatum: '1995-03-12',
      dateiname: 'Mühlrad_Max.jpg',
    };

    const result = service.matchByMetaXml([tile(nfd('Mühlrad_Max.jpg'))], [entry], [muehlrad]);

    expect(result[0]?.assignedPersonId).toBe(7);
  });
});
