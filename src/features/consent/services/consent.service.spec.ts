import { describe, it, expect } from 'vitest';
import { ConsentService } from './consent.service';
import type { Einwilligungsart, PersonEinwilligung } from '@/shared/types/domain.types';

const fotoArt: Einwilligungsart = {
  id: 1,
  bezeichnung: 'Verwendung Foto',
  schluessel: 'VF',
  idPersonTyp: null,
};
const andereArt: Einwilligungsart = {
  id: 2,
  bezeichnung: 'Lernplattform',
  schluessel: 'LP',
  idPersonTyp: null,
};

function einwilligung(overrides: Partial<PersonEinwilligung> = {}): PersonEinwilligung {
  return { idPerson: 7, idEinwilligungsart: 1, status: true, abgefragt: true, ...overrides };
}

describe('ConsentService', () => {
  const service = new ConsentService();

  describe('findFotoEinwilligungsart', () => {
    it('findet die Art anhand der Bezeichnung', () => {
      expect(service.findFotoEinwilligungsart([andereArt, fotoArt])).toBe(fotoArt);
    });

    it('findet die Art auch anhand des Schlüssels', () => {
      const perSchluessel: Einwilligungsart = {
        id: 3,
        bezeichnung: 'Bildnutzung',
        schluessel: 'FOTO_WEB',
        idPersonTyp: null,
      };

      expect(service.findFotoEinwilligungsart([perSchluessel])).toBe(perSchluessel);
    });

    it('liefert null, wenn die Schule keine Foto-Einwilligungsart pflegt', () => {
      expect(service.findFotoEinwilligungsart([andereArt])).toBeNull();
    });
  });

  describe('getStatus', () => {
    it('meldet granted bei abgefragter, erteilter Einwilligung', () => {
      expect(service.getStatus([einwilligung()], 1)).toBe('granted');
    });

    it('meldet denied bei abgefragter, verweigerter Einwilligung', () => {
      expect(service.getStatus([einwilligung({ status: false })], 1)).toBe('denied');
    });

    it('meldet notAsked, solange weder abgefragt noch zugestimmt wurde', () => {
      expect(service.getStatus([einwilligung({ abgefragt: false, status: false })], 1)).toBe('notAsked');
    });

    it('wertet eine Zustimmung auch ohne Häkchen bei „abgefragt“ als Einwilligung', () => {
      // Schulen pflegen in der Praxis oft nur die Zustimmung — das ist eine
      // Einwilligung und kein „noch nicht gefragt“.
      expect(service.getStatus([einwilligung({ abgefragt: false, status: true })], 1)).toBe('granted');
    });

    it('unterscheidet mit „abgefragt“ nur die Fälle ohne Zustimmung', () => {
      expect(service.getStatus([einwilligung({ abgefragt: true, status: false })], 1)).toBe('denied');
      expect(service.getStatus([einwilligung({ abgefragt: false, status: false })], 1)).toBe('notAsked');
    });

    it('meldet unknown, wenn kein Datensatz zur Art existiert', () => {
      expect(service.getStatus([einwilligung({ idEinwilligungsart: 2 })], 1)).toBe('unknown');
    });

    it('meldet unknown, wenn die Foto-Einwilligungsart unbekannt ist', () => {
      expect(service.getStatus([einwilligung()], null)).toBe('unknown');
    });
  });

  it('beschreibt jeden Status mit einem eigenen Text', () => {
    const texte = (['granted', 'denied', 'notAsked', 'unknown'] as const).map((status) =>
      service.describe(status)
    );

    expect(new Set(texte).size).toBe(4);
  });
});

describe('ConsentService.findFotoEinwilligungsart (Vermutung)', () => {
  const service = new ConsentService();
  const art = (id: number, bezeichnung: string, schluessel = ''): Einwilligungsart => ({
    id,
    bezeichnung,
    schluessel,
    idPersonTyp: null,
  });

  it.each([
    ['Foto', 'Verwendung Foto'],
    ['Bild', 'Recht am Bild'],
    ['Porträt mit ä', 'Porträtaufnahme'],
    ['Porträt mit Umlaut', 'Porträtaufnahme'],
    ['Abbildung', 'Abbildung in Publikationen'],
  ])('erkennt %s', (_name, bezeichnung) => {
    expect(service.findFotoEinwilligungsart([art(1, bezeichnung)])?.id).toBe(1);
  });

  it('erkennt die Kennung auch im Schlüssel', () => {
    expect(service.findFotoEinwilligungsart([art(1, 'Sonstiges', 'FOTO_WEB')])?.id).toBe(1);
  });

  it('bevorzugt "Foto" vor "Bild", wenn beides vorkommt', () => {
    const arten = [art(1, 'Recht am Bild'), art(2, 'Fotoveröffentlichung')];

    expect(service.findFotoEinwilligungsart(arten)?.id).toBe(2);
  });

  it('liefert null, wenn nichts passt', () => {
    expect(service.findFotoEinwilligungsart([art(1, 'Klassenfahrt'), art(2, 'Notfallkontakt')])).toBeNull();
  });

  it('liefert null bei leerem Katalog', () => {
    expect(service.findFotoEinwilligungsart([])).toBeNull();
  });
});

describe('ConsentService.resolveEinwilligungsart (Einstellung)', () => {
  const service = new ConsentService();
  const arten: Einwilligungsart[] = [
    { id: 1, bezeichnung: 'Recht am Bild', schluessel: 'RAB', idPersonTyp: null },
    { id: 2, bezeichnung: 'Klassenfahrt', schluessel: 'KF', idPersonTyp: null },
  ];

  it('nimmt die ausdrücklich gewählte Art', () => {
    expect(service.resolveEinwilligungsart(arten, 2, 'schueler')?.id).toBe(2);
  });

  it('schaltet bei "none" ab', () => {
    expect(service.resolveEinwilligungsart(arten, 'none', 'schueler')).toBeNull();
  });

  it('vermutet bei "auto"', () => {
    expect(service.resolveEinwilligungsart(arten, 'auto', 'schueler')?.id).toBe(1);
  });

  it('fällt auf die Vermutung zurück, wenn die gespeicherte ID fehlt', () => {
    expect(service.resolveEinwilligungsart(arten, 99, 'schueler')?.id).toBe(1);
  });

  it('liefert null, wenn die gespeicherte ID fehlt und nichts zu vermuten ist', () => {
    expect(
      service.resolveEinwilligungsart(
        [{ id: 5, bezeichnung: 'Sonstiges', schluessel: 'S', idPersonTyp: null }],
        99,
        'schueler'
      )
    ).toBeNull();
  });
});

describe('ConsentService — Einwilligungsarten je Personenkreis', () => {
  const service = new ConsentService();
  // idPersonTyp: 1 = Lehrer/Personal, 2 = Schüler, 3 = Erzieher.
  const katalog: Einwilligungsart[] = [
    { id: 1, bezeichnung: 'Foto Schüler', schluessel: '', idPersonTyp: 2 },
    { id: 2, bezeichnung: 'Foto Lehrkräfte', schluessel: '', idPersonTyp: 1 },
    { id: 3, bezeichnung: 'Foto ohne Zuordnung', schluessel: '', idPersonTyp: null },
  ];

  it('wählt im Schülermodus nur eine Art des Schülerkreises', () => {
    expect(service.resolveEinwilligungsart(katalog, 'auto', 'schueler')?.id).toBe(1);
  });

  it('wählt im Lehrermodus nur eine Art des Lehrerkreises', () => {
    expect(service.resolveEinwilligungsart(katalog, 'auto', 'lehrer')?.id).toBe(2);
  });

  it('lässt eine Art ohne gepflegten Personentyp für beide gelten', () => {
    const onlyWithoutType = [katalog[2] as Einwilligungsart];

    expect(service.resolveEinwilligungsart(onlyWithoutType, 'auto', 'schueler')?.id).toBe(3);
    expect(service.resolveEinwilligungsart(onlyWithoutType, 'auto', 'lehrer')?.id).toBe(3);
  });

  it('fällt auf den Vorschlag zurück, wenn die gewählte Art zum anderen Kreis gehört', () => {
    // Die Einstellung führt EINE Art. Wählt die Schule dort die Schülerart,
    // darf sie im Lehrermodus nicht gelten - dort wird wieder geraten.
    expect(service.resolveEinwilligungsart(katalog, 1, 'lehrer')?.id).toBe(2);
    expect(service.resolveEinwilligungsart(katalog, 1, 'schueler')?.id).toBe(1);
  });

  it('schaltet das Badge mit "none" in beiden Modi ab', () => {
    expect(service.resolveEinwilligungsart(katalog, 'none', 'lehrer')).toBeNull();
  });
});
