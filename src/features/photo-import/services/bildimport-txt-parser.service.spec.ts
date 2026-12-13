import { describe, it, expect } from 'vitest';
import { BildimportTxtParserService } from './bildimport-txt-parser.service';

const HANDBUCH_BEISPIEL = [
  '123;Mustermann;Max;12.03.1995;5a;IMAGE001.JPG',
  '125;Musterfrau;Johanna;24.06.1995;5b;IMAGE002.JPG',
].join('\n');

describe('BildimportTxtParserService', () => {
  const service = new BildimportTxtParserService();

  it('parst das Beispiel aus Anhang B des Handbuchs', () => {
    const result = service.parse(HANDBUCH_BEISPIEL);

    expect(result.ignoredLines).toEqual([]);
    expect(result.entries).toEqual([
      {
        id: 123,
        nachname: 'Mustermann',
        vorname: 'Max',
        geburtsdatum: '1995-03-12',
        klasse: '5a',
        dateiname: 'IMAGE001.JPG',
      },
      {
        id: 125,
        nachname: 'Musterfrau',
        vorname: 'Johanna',
        geburtsdatum: '1995-06-24',
        klasse: '5b',
        dateiname: 'IMAGE002.JPG',
      },
    ]);
  });

  it('kommt mit CRLF-Zeilenenden und Leerzeilen zurecht', () => {
    const result = service.parse('\r\n123;A;B;12.03.1995;5a;A.JPG\r\n\r\n');

    expect(result.entries).toHaveLength(1);
    expect(result.ignoredLines).toEqual([]);
  });

  it('überspringt eine optionale Kopfzeile', () => {
    const result = service.parse(
      'ID;Nachname;Vorname;Geburtsdatum;Klasse;Dateiname\n123;A;B;12.03.1995;5a;A.JPG'
    );

    expect(result.entries).toHaveLength(1);
    expect(result.ignoredLines).toEqual([]);
  });

  it('entfernt Leerraum um die Felder', () => {
    const result = service.parse(' 123 ; Mustermann ; Max ; 12.03.1995 ; 5a ; IMAGE001.JPG ');

    expect(result.entries[0]).toMatchObject({ id: 123, nachname: 'Mustermann', dateiname: 'IMAGE001.JPG' });
  });

  it('akzeptiert einen Eintrag ohne deutbares Geburtsdatum', () => {
    const result = service.parse('123;A;B;;5a;A.JPG');

    expect(result.entries[0]?.geburtsdatum).toBeNull();
    expect(result.ignoredLines).toEqual([]);
  });

  it('meldet zu kurze Zeilen als ignoriert', () => {
    const result = service.parse('123;A;B;12.03.1995;5a');

    expect(result.entries).toEqual([]);
    expect(result.ignoredLines).toEqual([1]);
  });

  it('meldet Zeilen ohne numerische ID als ignoriert', () => {
    const result = service.parse('abc;A;B;12.03.1995;5a;A.JPG');

    expect(result.ignoredLines).toEqual([1]);
  });

  it('meldet Zeilen ohne Dateinamen als ignoriert', () => {
    const result = service.parse('123;A;B;12.03.1995;5a;');

    expect(result.ignoredLines).toEqual([1]);
  });

  it('verarbeitet gültige Zeilen weiter, auch wenn eine Zeile fehlerhaft ist', () => {
    const result = service.parse('123;A;B;12.03.1995;5a;A.JPG\nkaputt\n125;C;D;24.06.1995;5b;B.JPG');

    expect(result.entries.map((e) => e.id)).toEqual([123, 125]);
    expect(result.ignoredLines).toEqual([2]);
  });

  it('liefert für eine leere Datei ein leeres Ergebnis', () => {
    expect(service.parse('')).toEqual({ entries: [], ignoredLines: [] });
  });
});
