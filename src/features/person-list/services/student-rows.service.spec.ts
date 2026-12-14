import { describe, it, expect } from 'vitest';
import { StudentRowsService, type StudentRowsInput } from './student-rows.service';
import { EMPTY_FILTER } from '@/shared/types/student-filter.types';
import { schuelerEintrag as student } from '../testing/schueler-eintrag.fixture';

describe('StudentRowsService', () => {
  const service = new StudentRowsService();

  it('sortiert nach Nachname, bei Gleichstand nach Vorname', () => {
    const gleich = [
      student({ id: 1, nachname: 'Mohnblume', vorname: 'Bernd' }),
      student({ id: 2, nachname: 'Mohnblume', vorname: 'Anna' }),
      student({ id: 3, nachname: 'Ameise', vorname: 'Zoe' }),
    ];

    expect(service.sortByNachname(gleich).map((s) => s.id)).toEqual([3, 2, 1]);
  });

  it('sortiert Umlaute nach deutscher Sortierreihenfolge', () => {
    const umlaute = [student({ id: 1, nachname: 'Zebra' }), student({ id: 2, nachname: 'Ärger' })];

    expect(service.sortByNachname(umlaute).map((s) => s.id)).toEqual([2, 1]);
  });

  it('sortiert die Eingabeliste nicht in-place', () => {
    const input = [student({ id: 1, nachname: 'Zebra' }), student({ id: 2, nachname: 'Ameise' })];

    service.sortByNachname(input);

    expect(input.map((s) => s.id)).toEqual([1, 2]);
  });

  it('baut Anzeigezeilen mit Klassenkürzel und Fotostatus', () => {
    const rows = service.toRows(
      [student({ id: 1, idKlasse: 10 }), student({ id: 2, idKlasse: 99 })],
      [{ id: 10, kuerzel: '5a', bezeichnung: 'Klasse 5a' }],
      new Set([1])
    );

    expect(rows[0]).toMatchObject({ id: 1, merkmal: '5a', hasFoto: true });
    expect(rows[1]).toMatchObject({ id: 2, merkmal: '', hasFoto: false });
  });

  describe('rows (Sperre und Auswahl)', () => {
    const input: StudentRowsInput = {
      students: [
        student({ id: 1, nachname: 'Zebra', idJahrgang: 5, status: 2 }),
        student({ id: 2, nachname: 'Ameise', idJahrgang: 5, status: 2 }),
        student({ id: 3, nachname: 'Biene', idJahrgang: 6, status: 3 }),
      ],
      filter: { ...EMPTY_FILTER, idsStatus: [2] },
      klassen: [],
      fotoStatus: new Set([2]),
      isListFromPhotos: false,
      candidateIds: [],
    };

    it('zeigt mit der Status-Vorbelegung allein keine Zeilen', () => {
      expect(service.isUnlocked(input.filter, false)).toBe(false);
      expect(service.rows(input)).toEqual([]);
    });

    it('zeigt nach einer Eingrenzung die passenden Zeilen sortiert', () => {
      const rows = service.rows({ ...input, filter: { ...input.filter, idJahrgang: 5 } });

      expect(rows.map((r) => r.id)).toEqual([2, 1]);
      expect(rows[0]?.hasFoto).toBe(true);
    });

    it('zeigt mit "Alle Schüler" die ganze Schule, Status wirkt weiter', () => {
      const rows = service.rows({ ...input, filter: { ...input.filter, showAll: true } });

      expect(rows.map((r) => r.id)).toEqual([2, 1]);
    });

    it('folgt bei "Liste aus den Fotos" nur den Kandidaten und übergeht die Filter', () => {
      const rows = service.rows({ ...input, isListFromPhotos: true, candidateIds: [3] });

      expect(service.isUnlocked(input.filter, true)).toBe(true);
      expect(rows.map((r) => r.id)).toEqual([3]);
    });
  });
});
