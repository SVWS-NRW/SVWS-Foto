import { describe, it, expect, vi, type Mock } from 'vitest';
import { nextTick, ref, type Ref } from 'vue';
import { withSetup } from '@/shared/testing/with-setup';
import { usePersonListSync } from './usePersonListSync';
import { useStudentFilters } from './useStudentFilters';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useSchoolYearStore } from '@/stores/school-year.store';
import { useStudentListStore } from '@/stores/student-list.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { schuelerEintrag } from '../testing/schueler-eintrag.fixture';
import type { PersonRowViewModel } from '../types/person-list.types';

function zeile(id: number): PersonRowViewModel {
  return { id, nachname: `N${id}`, vorname: `V${id}`, merkmal: '', hasFoto: false };
}

interface FakeList {
  readonly rows: Ref<PersonRowViewModel[]>;
  readonly load: Mock<() => Promise<void>>;
  readonly ensureLoaded: Mock<() => Promise<void>>;
  readonly loadFotoStatusFor: Mock<(ids: readonly number[]) => Promise<void>>;
}

function fakeList(rows = ref<PersonRowViewModel[]>([])): FakeList {
  return {
    rows,
    load: vi.fn(async () => undefined),
    ensureLoaded: vi.fn(async () => undefined),
    loadFotoStatusFor: vi.fn<(ids: readonly number[]) => Promise<void>>(async () => undefined),
  };
}

describe('usePersonListSync', () => {
  it('fragt den Fotostatus sofort und bei jeder Änderung nur für die sichtbaren Zeilen ab', async () => {
    const rows = ref([zeile(1), zeile(2)]);
    const liste = fakeList(rows);
    const { app } = withSetup(() => usePersonListSync(liste));

    expect(liste.loadFotoStatusFor).toHaveBeenLastCalledWith([1, 2]);
    rows.value = [zeile(3)];
    await nextTick();

    expect(liste.loadFotoStatusFor).toHaveBeenLastCalledWith([3]);
    app.unmount();
  });

  it('lädt beim Einhängen nur nach, was fehlt', () => {
    const liste = fakeList();
    const { app } = withSetup(() => usePersonListSync(liste));

    expect(liste.ensureLoaded).toHaveBeenCalledTimes(1);
    expect(liste.load).not.toHaveBeenCalled();
    app.unmount();
  });

  it('lädt die Schülerliste bei einem Abschnittswechsel neu, das Kollegium nicht', async () => {
    const liste = fakeList();
    const { result, app } = withSetup(() => {
      usePersonListSync(liste);
      return { schoolYear: useSchoolYearStore(), mode: usePersonModeStore() };
    });

    result.schoolYear.idAktiverAbschnitt = 7;
    await nextTick();
    expect(liste.load).toHaveBeenCalledTimes(1);

    result.mode.setModus('lehrer');
    result.schoolYear.idAktiverAbschnitt = 8;
    await nextTick();
    expect(liste.load).toHaveBeenCalledTimes(1);
    app.unmount();
  });

  it('verwirft die Markierung einer Person, die die Filterung nicht mehr zeigt', async () => {
    const rows = ref([zeile(1)]);
    const liste = fakeList(rows);
    const { result, app } = withSetup(() => {
      usePersonListSync(liste);
      return usePhotoStagingStore();
    });
    result.selectPerson(1);

    rows.value = [zeile(2)];
    await nextTick();

    expect(result.selectedPersonId).toBeNull();
    app.unmount();
  });

  it('fragt vor einer Eingrenzung nichts, danach nur die gefilterten Schüler ab', async () => {
    const { result, app } = withSetup(() => {
      const store = useStudentListStore();
      const filters = useStudentFilters();
      const liste = { ...fakeList(), rows: filters.rows };
      usePersonListSync(liste);
      return { store, filters, liste };
    });
    result.store.students = [
      schuelerEintrag({ id: 1, idKlasse: 10 }),
      schuelerEintrag({ id: 2, idKlasse: 11 }),
      schuelerEintrag({ id: 3, idKlasse: 10 }),
    ];
    await nextTick();
    expect(result.liste.loadFotoStatusFor).toHaveBeenLastCalledWith([]);

    result.filters.setFilter('idKlasse', 10);
    await nextTick();

    expect(result.liste.loadFotoStatusFor).toHaveBeenLastCalledWith([1, 3]);
    app.unmount();
  });
});
