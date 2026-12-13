import { describe, it, expect } from 'vitest';
import { StudentCascadeService } from './student-cascade.service';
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

describe('StudentCascadeService', () => {
  const service = new StudentCascadeService();

  describe('availableKlassen (Kaskade Jahrgang -> Klassen)', () => {
    const klassen = [
      { id: 10, kuerzel: '10a', bezeichnung: '10a' },
      { id: 11, kuerzel: '11b', bezeichnung: '11b' },
      { id: 12, kuerzel: '12c', bezeichnung: '12c' },
    ];

    it('liefert ohne Jahrgang alle Klassen', () => {
      expect(service.availableKlassen(klassen, students, null).map((k) => k.id)).toEqual([10, 11, 12]);
    });

    it('liefert nur die Klassen des gewählten Jahrgangs', () => {
      expect(service.availableKlassen(klassen, students, 5).map((k) => k.id)).toEqual([10, 11]);
      expect(service.availableKlassen(klassen, students, 6).map((k) => k.id)).toEqual([10]);
    });
  });

  describe('doppelte Katalogeinträge', () => {
    // Der SVWS-Katalog eines Abschnitts kann dieselbe Klasse mehrfach führen.
    // In der Auswahlliste stand dann zweimal "10a".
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

    it('zeigt jede Kennung nur einmal - mit und ohne Jahrgang', () => {
      expect(service.availableKlassen(doppelt, beideKlassen, null).map((k) => k.kuerzel)).toEqual([
        '10a',
        '11b',
      ]);
      expect(service.availableKlassen(doppelt, beideKlassen, 5).map((k) => k.kuerzel)).toEqual([
        '10a',
        '11b',
      ]);
    });

    it('unterscheidet dabei nicht nach Groß-/Kleinschreibung und Leerzeichen', () => {
      const unsauber = [
        { id: 10, kuerzel: '10A', bezeichnung: '10A' },
        { id: 20, kuerzel: ' 10a ', bezeichnung: '10a' },
      ];

      expect(service.availableKlassen(unsauber, beideKlassen, null)).toHaveLength(1);
    });

    it('fasst auch gleichnamige Kurse zusammen', () => {
      const kurse = [
        { id: 100, kuerzel: 'M-GK' },
        { id: 200, kuerzel: 'M-GK' },
      ];

      expect(service.availableKurse(kurse, beideKlassen, null, null)).toHaveLength(1);
    });

    it('behält Einträge ohne Kennung einzeln', () => {
      const withoutKuerzel = [
        { id: 10, kuerzel: '', bezeichnung: 'ohne' },
        { id: 20, kuerzel: '', bezeichnung: 'auch ohne' },
      ];

      expect(service.availableKlassen(withoutKuerzel, beideKlassen, null)).toHaveLength(2);
    });
  });

  describe('availableKurse (Kaskade Jahrgang/Klasse -> Kurse)', () => {
    const kurse = [
      { id: 100, kuerzel: 'M-GK' },
      { id: 101, kuerzel: 'D-LK' },
      { id: 102, kuerzel: 'E-GK' },
    ];

    it('liefert ohne Auswahl alle Kurse', () => {
      expect(service.availableKurse(kurse, students, null, null).map((k) => k.id)).toEqual([100, 101, 102]);
    });

    it('schränkt auf die Kurse des Jahrgangs ein', () => {
      expect(service.availableKurse(kurse, students, 5, null).map((k) => k.id)).toEqual([100, 101]);
    });

    it('schränkt bei gewählter Klasse weiter auf deren Kurse ein', () => {
      expect(service.availableKurse(kurse, students, 5, 11).map((k) => k.id)).toEqual([101]);
    });
  });

  describe('withChange (abhängige Filter bereinigen)', () => {
    const bestand = {
      klassen: [
        { id: 10, kuerzel: '10a', bezeichnung: '10a' },
        { id: 11, kuerzel: '11b', bezeichnung: '11b' },
      ],
      kurse: [
        { id: 100, kuerzel: 'M-GK' },
        { id: 101, kuerzel: 'D-LK' },
      ],
      students,
    };

    it('setzt den geänderten Wert', () => {
      expect(service.withChange(EMPTY_FILTER, 'suchtext', 'anna', bestand).suchtext).toBe('anna');
    });

    it('verwirft eine Klasse außerhalb des neuen Jahrgangs', () => {
      const vorher = { ...EMPTY_FILTER, idKlasse: 11 };

      expect(service.withChange(vorher, 'idJahrgang', 6, bestand).idKlasse).toBeNull();
    });

    it('behält eine Klasse, die zum neuen Jahrgang gehört', () => {
      const vorher = { ...EMPTY_FILTER, idKlasse: 10 };

      expect(service.withChange(vorher, 'idJahrgang', 6, bestand).idKlasse).toBe(10);
    });

    it('verwirft einen Kurs, der nicht zur neuen Klasse passt', () => {
      const vorher = { ...EMPTY_FILTER, idKurs: 100 };

      expect(service.withChange(vorher, 'idKlasse', 11, bestand).idKurs).toBeNull();
    });

    it('verwirft einen Kurs, der nicht zum neuen Jahrgang passt', () => {
      const vorher = { ...EMPTY_FILTER, idKurs: 100 };

      expect(service.withChange(vorher, 'idJahrgang', 6, bestand).idKurs).toBeNull();
    });

    it('lässt Klasse und Kurs bei anderen Filtern unangetastet', () => {
      const vorher = { ...EMPTY_FILTER, idKlasse: 11, idKurs: 100 };

      expect(service.withChange(vorher, 'idsStatus', [3], bestand)).toEqual({ ...vorher, idsStatus: [3] });
    });
  });
});
