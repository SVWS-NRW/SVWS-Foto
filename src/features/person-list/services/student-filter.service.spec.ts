import { describe, it, expect } from 'vitest';
import { StudentFilterService } from './student-filter.service';
import { EMPTY_FILTER } from '@/shared/types/student-filter.types';
import { schuelerEintrag as student } from '../testing/schueler-eintrag.fixture';
import type { SchuelerListeEintrag } from '@/shared/types/domain.types';

const students: SchuelerListeEintrag[] = [
  student({
    id: 1,
    nachname: 'Mustermann',
    vorname: 'Max',
    idKlasse: 10,
    idJahrgang: 5,
    status: 2,
    kurse: [100],
  }),
  student({
    id: 2,
    nachname: 'Musterfrau',
    vorname: 'Johanna',
    idKlasse: 11,
    idJahrgang: 5,
    status: 2,
    kurse: [101],
  }),
  student({ id: 3, nachname: 'Abgang', vorname: 'Anna', idKlasse: 10, idJahrgang: 6, status: 3, kurse: [] }),
];

describe('StudentFilterService', () => {
  const service = new StudentFilterService();

  it('lässt ohne Filter alle Schüler durch', () => {
    expect(service.apply(students, EMPTY_FILTER)).toHaveLength(3);
  });

  it('filtert nach einem einzelnen Status', () => {
    const result = service.apply(students, { ...EMPTY_FILTER, idsStatus: [2] });

    expect(result.map((s) => s.id)).toEqual([1, 2]);
  });

  it('filtert nach mehreren Status (Mehrfachauswahl)', () => {
    const result = service.apply(students, { ...EMPTY_FILTER, idsStatus: [2, 3] });

    expect(result.map((s) => s.id)).toEqual([1, 2, 3]);
  });

  it('ignoriert einen leeren Status-Filter', () => {
    expect(service.apply(students, { ...EMPTY_FILTER, idsStatus: [] })).toHaveLength(3);
  });

  it('filtert nach Klasse', () => {
    const result = service.apply(students, { ...EMPTY_FILTER, idKlasse: 10 });

    expect(result.map((s) => s.id)).toEqual([1, 3]);
  });

  it('filtert nach Jahrgang', () => {
    const result = service.apply(students, { ...EMPTY_FILTER, idJahrgang: 6 });

    expect(result.map((s) => s.id)).toEqual([3]);
  });

  it('filtert nach einem einzelnen Kurs', () => {
    const result = service.apply(students, { ...EMPTY_FILTER, idKurs: 100 });

    expect(result.map((s) => s.id)).toEqual([1]);
  });

  it('ignoriert einen leeren Kursfilter', () => {
    expect(service.apply(students, { ...EMPTY_FILTER, idKurs: null })).toHaveLength(3);
  });

  it('sucht case-insensitiv in Nach- und Vorname', () => {
    expect(service.apply(students, { ...EMPTY_FILTER, suchtext: 'JOHANNA' }).map((s) => s.id)).toEqual([2]);
    expect(service.apply(students, { ...EMPTY_FILTER, suchtext: 'muster' })).toHaveLength(2);
  });

  it('ignoriert reinen Leerraum in der Suche', () => {
    expect(service.apply(students, { ...EMPTY_FILTER, suchtext: '   ' })).toHaveLength(3);
  });

  it('verknüpft mehrere Filter konjunktiv', () => {
    const result = service.apply(students, {
      ...EMPTY_FILTER,
      idsStatus: [2],
      idKlasse: 10,
      suchtext: 'max',
    });

    expect(result.map((s) => s.id)).toEqual([1]);
  });

  it('liefert bei widersprüchlichen Filtern eine leere Liste', () => {
    expect(service.apply(students, { ...EMPTY_FILTER, idKlasse: 11, idJahrgang: 6 })).toEqual([]);
  });

  describe('doppelte Katalogeinträge', () => {
    // Der SVWS-Katalog eines Abschnitts kann dieselbe Klasse mehrfach führen.
    const doppelt = [
      { id: 10, kuerzel: '10a', bezeichnung: '10a' },
      { id: 20, kuerzel: '10a', bezeichnung: '10a (zweiter Eintrag)' },
      { id: 11, kuerzel: '11b', bezeichnung: '11b' },
    ];
    const beideKlassen = [
      student({ id: 1, idKlasse: 10, idJahrgang: 5 }),
      student({ id: 2, idKlasse: 20, idJahrgang: 5 }),
      student({ id: 3, idKlasse: 11, idJahrgang: 5 }),
    ];

    it('filtert trotzdem ALLE gleichnamigen Klassen mit', () => {
      // Sonst verschwänden die Schüler des ausgeblendeten Zwillings.
      const gefiltert = service.apply(beideKlassen, { ...EMPTY_FILTER, idKlasse: 10 }, doppelt);

      expect(gefiltert.map((s) => s.id)).toEqual([1, 2]);
    });

    it('filtert ohne Katalog weiterhin nach der gewählten ID allein', () => {
      expect(service.apply(beideKlassen, { ...EMPTY_FILTER, idKlasse: 10 }).map((s) => s.id)).toEqual([1]);
    });
  });

  describe('isRestricting (Sperre "erst eingrenzen")', () => {
    it('zählt den leeren Filter nicht als Eingrenzung', () => {
      expect(service.isRestricting(EMPTY_FILTER)).toBe(false);
    });

    it('zählt die Status-Vorbelegung "Aktiv" NICHT als Eingrenzung', () => {
      expect(service.isRestricting({ ...EMPTY_FILTER, idsStatus: [2] })).toBe(false);
    });

    it.each([
      ['Jahrgang', { idJahrgang: 5 }],
      ['Klasse', { idKlasse: 10 }],
      ['Kurs', { idKurs: 100 }],
      ['Suche', { suchtext: 'muster' }],
    ])('zählt %s als Eingrenzung', (_name, teil) => {
      expect(service.isRestricting({ ...EMPTY_FILTER, idsStatus: [2], ...teil })).toBe(true);
    });

    it('zählt reinen Leerraum in der Suche nicht', () => {
      expect(service.isRestricting({ ...EMPTY_FILTER, suchtext: '   ' })).toBe(false);
    });

    it('hebt die Sperre mit "Alle Schüler" ausdrücklich auf', () => {
      expect(service.isRestricting({ ...EMPTY_FILTER, idsStatus: [2], showAll: true })).toBe(true);
    });
  });
});
