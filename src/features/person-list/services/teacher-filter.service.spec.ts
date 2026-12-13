import { describe, it, expect } from 'vitest';
import { TeacherFilterService } from './teacher-filter.service';
import { EMPTY_TEACHER_FILTER, type TeacherFilter } from '@/shared/types/teacher-filter.types';
import type { LehrerListeEintrag } from '@/shared/types/domain.types';

function lehrkraft(overrides: Partial<LehrerListeEintrag> = {}): LehrerListeEintrag {
  return {
    id: 1,
    kuerzel: 'MUE',
    nachname: 'Mühlrad',
    vorname: 'Anna',
    geschlecht: 'w',
    geburtsdatum: '1980-04-01',
    personalTyp: 'LEHRER',
    istSichtbar: true,
    istAktiv: true,
    ...overrides,
  };
}

const bestand: LehrerListeEintrag[] = [
  lehrkraft({ id: 1, kuerzel: 'MUE', nachname: 'Mühlrad', vorname: 'Anna' }),
  lehrkraft({ id: 2, kuerzel: 'SCH', nachname: 'Seifenkiste', vorname: 'Bernd', istAktiv: false }),
  lehrkraft({ id: 3, kuerzel: 'BUE', nachname: 'Büro', vorname: 'Carla', personalTyp: 'SEKRETARIAT' }),
  lehrkraft({
    id: 4,
    kuerzel: 'ALT',
    nachname: 'Alt',
    vorname: 'Dieter',
    istSichtbar: false,
    istAktiv: false,
  }),
];

function filter(overrides: Partial<TeacherFilter> = {}): TeacherFilter {
  return { ...EMPTY_TEACHER_FILTER, ...overrides };
}

const service = new TeacherFilterService();
const withPhoto = new Set([1, 3]);

describe('TeacherFilterService.apply', () => {
  it('zeigt in der Vorgabe die aktiven und sichtbaren Lehrkräfte', () => {
    // Anders als bei den Schülern gibt es keine Sperre "erst eingrenzen": Der
    // ganze Bestand kommt in einem Abruf, eine Sperre wäre Schikane.
    const gefiltert = service.apply(bestand, filter(), withPhoto);

    expect(gefiltert.map((entry) => entry.id)).toEqual([1, 3]);
  });

  it('zeigt mit "sichtbar" auch die nicht mehr aktiven', () => {
    const gefiltert = service.apply(bestand, filter({ sichtbarkeit: 'sichtbar' }), withPhoto);

    expect(gefiltert.map((entry) => entry.id)).toEqual([1, 2, 3]);
  });

  it('zeigt mit "alle" auch die ausgeblendeten', () => {
    const gefiltert = service.apply(bestand, filter({ sichtbarkeit: 'alle' }), withPhoto);

    expect(gefiltert.map((entry) => entry.id)).toEqual([1, 2, 3, 4]);
  });

  it('sucht in Nachname, Vorname UND Kürzel', () => {
    // Das Kürzel ist im Kollegium der gebräuchlichste Bezeichner - wer "MUE"
    // tippt, meint Frau Muehlrad.
    expect(service.apply(bestand, filter({ suchtext: 'mue' }), withPhoto).map((e) => e.id)).toEqual([1]);
    expect(service.apply(bestand, filter({ suchtext: 'carla' }), withPhoto).map((e) => e.id)).toEqual([3]);
    expect(service.apply(bestand, filter({ suchtext: 'büro' }), withPhoto).map((e) => e.id)).toEqual([3]);
  });

  it('filtert nach Personaltyp', () => {
    const gefiltert = service.apply(bestand, filter({ personalTyp: 'SEKRETARIAT' }), withPhoto);

    expect(gefiltert.map((entry) => entry.id)).toEqual([3]);
  });

  it('filtert nach vorhandenem Foto', () => {
    const ohne = service.apply(bestand, filter({ fotoStatus: 'ohne', sichtbarkeit: 'alle' }), withPhoto);
    const mit = service.apply(bestand, filter({ fotoStatus: 'mit', sichtbarkeit: 'alle' }), withPhoto);

    expect(ohne.map((entry) => entry.id)).toEqual([2, 4]);
    expect(mit.map((entry) => entry.id)).toEqual([1, 3]);
  });

  it('verknüpft alle Filter mit UND', () => {
    const gefiltert = service.apply(bestand, filter({ suchtext: 'e', personalTyp: 'LEHRER' }), withPhoto);

    expect(gefiltert.map((entry) => entry.id)).toEqual([1]);
  });
});

describe('TeacherFilterService — Kataloge und Zeilen', () => {
  it('bietet jeden vorkommenden Personaltyp einmal an', () => {
    expect(service.availablePersonalTypen(bestand)).toEqual(['LEHRER', 'SEKRETARIAT']);
  });

  it('lässt leere Personaltypen aus dem Katalog heraus', () => {
    const withoutType = [...bestand, lehrkraft({ id: 5, personalTyp: '' })];

    expect(service.availablePersonalTypen(withoutType)).toEqual(['LEHRER', 'SEKRETARIAT']);
  });

  it('sortiert nach Nachname, dann Vorname', () => {
    const sortiert = service.sortByNachname(bestand);

    expect(sortiert.map((entry) => entry.nachname)).toEqual(['Alt', 'Büro', 'Mühlrad', 'Seifenkiste']);
  });

  it('setzt das Kürzel in die Merkmalsspalte und heftet den Fotostatus an', () => {
    const zeilen = service.toRows([lehrkraft({ id: 1 }), lehrkraft({ id: 9, kuerzel: 'XYZ' })], withPhoto);

    expect(zeilen).toEqual([
      { id: 1, nachname: 'Mühlrad', vorname: 'Anna', merkmal: 'MUE', hasFoto: true },
      { id: 9, nachname: 'Mühlrad', vorname: 'Anna', merkmal: 'XYZ', hasFoto: false },
    ]);
  });
});
