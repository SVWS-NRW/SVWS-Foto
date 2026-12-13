import { describe, it, expect } from 'vitest';
import { nextTick } from 'vue';
import { withSetup, type WithSetupResult } from '@/shared/testing/with-setup';
import { useStudentFilters, type StudentFilters } from './useStudentFilters';
import { useStudentListStore } from '@/stores/student-list.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import type { SchuelerListeEintrag } from '@/shared/types/domain.types';

function student(overrides: Partial<SchuelerListeEintrag>): SchuelerListeEintrag {
  return {
    id: 1,
    nachname: 'A',
    vorname: 'B',
    geschlecht: 'd',
    geburtsdatum: null,
    idKlasse: 1,
    idJahrgang: 1,
    jahrgang: '05',
    status: 2,
    kurse: [],
    ...overrides,
  };
}

const AKTIV_KATALOG = {
  klassen: [],
  jahrgaenge: [],
  kurse: [],
  status: [
    { id: 2, kuerzel: 'Aktiv', text: 'Aktiv' },
    { id: 3, kuerzel: 'Abgang', text: 'Abgang' },
  ],
};

/** Baut Composable + Store innerhalb desselben (von withSetup erzeugten) Pinia. */
function setup(): WithSetupResult<{
  store: ReturnType<typeof useStudentListStore>;
  filters: StudentFilters;
}> {
  return withSetup(() => {
    const store = useStudentListStore();
    const filters = useStudentFilters();
    return { store, filters };
  });
}

describe('useStudentFilters', () => {
  it('belegt den Status-Filter beim Laden des Katalogs mit "Aktiv" vor', async () => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1, status: 2 }), student({ id: 2, status: 3 })];

    result.store.setCatalogs(AKTIV_KATALOG);
    await nextTick();

    expect(result.filters.filter.value.idsStatus).toEqual([2]);
    // Der Status allein zeigt noch nichts an — erst eine echte Eingrenzung tut das.
    result.filters.setFilter('idJahrgang', 1);
    expect(result.filters.rows.value.map((r) => r.id)).toEqual([1]);
    app.unmount();
  });

  it('zeigt ohne echte Eingrenzung keine Zeilen', async () => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1 }), student({ id: 2 })];
    result.store.setCatalogs(AKTIV_KATALOG);
    await nextTick();

    expect(result.filters.hasActiveFilter.value).toBe(false);
    expect(result.filters.rows.value).toEqual([]);
    expect(result.filters.matchCount.value).toBe(0);
    app.unmount();
  });

  it.each([
    ['Jahrgang', 'idJahrgang' as const, 1 as number | null],
    ['Klasse', 'idKlasse' as const, 1 as number | null],
  ])('zeigt Zeilen, sobald nach %s eingegrenzt wurde', async (_name, feld, wert) => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1 })];
    result.store.setCatalogs(AKTIV_KATALOG);
    await nextTick();

    result.filters.setFilter(feld, wert);

    expect(result.filters.hasActiveFilter.value).toBe(true);
    expect(result.filters.rows.value.map((r) => r.id)).toEqual([1]);
    app.unmount();
  });

  it('zeigt mit dem Schalter "Alle Schüler" die ganze Liste, ohne den Status aufzuheben', async () => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1, status: 2 }), student({ id: 2, status: 3 })];
    result.store.setCatalogs(AKTIV_KATALOG);
    await nextTick();

    result.filters.setFilter('showAll', true);

    expect(result.filters.hasActiveFilter.value).toBe(true);
    expect(result.filters.rows.value.map((r) => r.id)).toEqual([1]);
    app.unmount();
  });

  it('zeigt beim Zurücksetzen wieder keine Zeilen', async () => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1 })];
    result.store.setCatalogs(AKTIV_KATALOG);
    await nextTick();
    result.filters.setFilter('idKlasse', 1);
    expect(result.filters.rows.value).toHaveLength(1);

    result.filters.resetFilter();

    expect(result.filters.hasActiveFilter.value).toBe(false);
    expect(result.filters.rows.value).toEqual([]);
    app.unmount();
  });

  it('setzt beim Zurücksetzen auf den Standard "Aktiv" zurück', async () => {
    const { result, app } = setup();
    result.store.setCatalogs(AKTIV_KATALOG);
    await nextTick();

    result.filters.setFilter('idsStatus', []);
    expect(result.filters.filter.value.idsStatus).toEqual([]);

    result.filters.resetFilter();
    expect(result.filters.filter.value.idsStatus).toEqual([2]);
    app.unmount();
  });
});

describe('useStudentFilters — Liste aus den geladenen Fotos', () => {
  // Die Gegenrichtung zur gefilterten Zuordnung: Statt die Fotos auf die
  // Filterung zu begrenzen, richtet sich die Liste nach den Fotos.
  it('zeigt genau die Personen, die die geladenen Fotos meinen', () => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1 }), student({ id: 2 }), student({ id: 3 })];
    const staging = usePhotoStagingStore();

    staging.setCandidateIds([3, 1]);
    staging.setListFromPhotos(true);

    expect(result.filters.rows.value.map((row) => row.id)).toEqual([1, 3]);
    app.unmount();
  });

  // Ohne das bliebe die Liste leer: Die Sperre "erst eingrenzen" wäre weiter
  // wirksam, obwohl die Fotos die Eingrenzung bereits vorgeben.
  it('hebt die Sperre „erst eingrenzen“ auf', () => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1 })];
    const staging = usePhotoStagingStore();

    staging.setCandidateIds([1]);
    staging.setListFromPhotos(true);

    expect(result.filters.hasActiveFilter.value).toBe(true);
    app.unmount();
  });

  it('übergeht die übrigen Filter', () => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1, idJahrgang: 1 }), student({ id: 2, idJahrgang: 2 })];
    const staging = usePhotoStagingStore();
    result.filters.setFilter('idJahrgang', 2);

    staging.setCandidateIds([1]);
    staging.setListFromPhotos(true);

    expect(result.filters.rows.value.map((row) => row.id)).toEqual([1]);
    app.unmount();
  });

  it('zeigt ausgeschaltet wieder die gefilterte Liste', () => {
    const { result, app } = setup();
    result.store.students = [student({ id: 1, idJahrgang: 1 }), student({ id: 2, idJahrgang: 2 })];
    const staging = usePhotoStagingStore();
    result.filters.setFilter('idJahrgang', 2);
    staging.setCandidateIds([1]);
    staging.setListFromPhotos(true);

    staging.setListFromPhotos(false);

    expect(result.filters.rows.value.map((row) => row.id)).toEqual([2]);
    app.unmount();
  });
});
