import { describe, it, expect } from 'vitest';
import { MetaXmlParserService } from './meta-xml-parser.service';

describe('MetaXmlParserService', () => {
  const service = new MetaXmlParserService();

  it('liest deutsche Feldnamen aus Kindelementen', () => {
    const xml = `<?xml version="1.0"?>
      <fotos>
        <schueler>
          <nachname>Mustermann</nachname>
          <vorname>Max</vorname>
          <geburtsdatum>12.03.1995</geburtsdatum>
          <dateiname>IMAGE001.JPG</dateiname>
        </schueler>
      </fotos>`;

    const result = service.parse(xml);

    expect(result.incomplete).toBe(0);
    expect(result.entries).toEqual([
      { nachname: 'Mustermann', vorname: 'Max', geburtsdatum: '1995-03-12', dateiname: 'IMAGE001.JPG' },
    ]);
  });

  it('liest englische Feldnamen', () => {
    const xml = `<photos><photo>
        <lastname>Musterfrau</lastname><firstname>Johanna</firstname>
        <birthday>1995-06-24</birthday><file>IMAGE002.JPG</file>
      </photo></photos>`;

    expect(service.parse(xml).entries).toEqual([
      { nachname: 'Musterfrau', vorname: 'Johanna', geburtsdatum: '1995-06-24', dateiname: 'IMAGE002.JPG' },
    ]);
  });

  it('liest das Format der Fotografen-CD (portrait mit filepath)', () => {
    const xml = `<?xml version="1.0"?>
      <meta-data>
        <generationdate>28.09.2018</generationdate>
        <organization><name>Testschule</name></organization>
        <portrait id="6653784">
          <firstname>Johanna</firstname>
          <lastname>Musterfrau</lastname>
          <course>5.1</course>
          <filepath>6653784.jpg</filepath>
          <birthday>24.06.1995</birthday>
          <barcode>000209</barcode>
        </portrait>
      </meta-data>`;

    const result = service.parse(xml);

    expect(result.incomplete).toBe(0);
    expect(result.entries).toEqual([
      { nachname: 'Musterfrau', vorname: 'Johanna', geburtsdatum: '1995-06-24', dateiname: '6653784.jpg' },
    ]);
  });

  it('liest Felder auch aus Attributen', () => {
    const xml = `<fotos><schueler nachname="Mustermann" vorname="Max" geburtsdatum="12.03.1995" datei="A.JPG"/></fotos>`;

    expect(service.parse(xml).entries).toEqual([
      { nachname: 'Mustermann', vorname: 'Max', geburtsdatum: '1995-03-12', dateiname: 'A.JPG' },
    ]);
  });

  it('ignoriert Namensraum-Präfixe', () => {
    const xml = `<ns:fotos xmlns:ns="urn:test"><ns:schueler>
        <ns:nachname>A</ns:nachname><ns:vorname>B</ns:vorname><ns:dateiname>A.JPG</ns:dateiname>
      </ns:schueler></ns:fotos>`;

    expect(service.parse(xml).entries).toHaveLength(1);
  });

  it('setzt geburtsdatum auf null, wenn es fehlt oder unlesbar ist', () => {
    const xml = `<fotos><schueler><nachname>A</nachname><vorname>B</vorname><dateiname>A.JPG</dateiname></schueler>
      <schueler><nachname>C</nachname><vorname>D</vorname><geburtsdatum>Unfug</geburtsdatum><dateiname>B.JPG</dateiname></schueler></fotos>`;

    const result = service.parse(xml);

    expect(result.entries.map((e) => e.geburtsdatum)).toEqual([null, null]);
  });

  it('zählt Datensätze ohne Vornamen als unvollständig', () => {
    const xml = `<fotos><schueler><nachname>A</nachname><dateiname>A.JPG</dateiname></schueler></fotos>`;

    const result = service.parse(xml);

    expect(result.entries).toEqual([]);
    expect(result.incomplete).toBe(1);
  });

  it('ignoriert Datensätze ohne Dateinamen vollständig', () => {
    const xml = `<fotos><schueler><nachname>A</nachname><vorname>B</vorname></schueler></fotos>`;

    expect(service.parse(xml)).toEqual({ entries: [], incomplete: 0 });
  });

  it('liest mehrere Datensätze in Dokumentreihenfolge', () => {
    const xml = `<fotos>
        <s><nachname>A</nachname><vorname>1</vorname><dateiname>A.JPG</dateiname></s>
        <s><nachname>B</nachname><vorname>2</vorname><dateiname>B.JPG</dateiname></s>
      </fotos>`;

    expect(service.parse(xml).entries.map((e) => e.nachname)).toEqual(['A', 'B']);
  });

  it('wirft bei nicht wohlgeformtem XML', () => {
    expect(() => service.parse('<fotos><schueler>')).toThrow(SyntaxError);
  });

  it('liefert für ein leeres Dokument ein leeres Ergebnis', () => {
    expect(service.parse('<fotos/>')).toEqual({ entries: [], incomplete: 0 });
  });
});
