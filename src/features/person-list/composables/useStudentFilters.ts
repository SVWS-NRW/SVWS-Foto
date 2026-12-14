import { computed, watch, type ComputedRef } from 'vue';
import { StudentCascadeService } from '../services/student-cascade.service';
import { StudentRowsService } from '../services/student-rows.service';
import { StudentStatusDefaultService } from '../services/student-status-default.service';
import { EMPTY_FILTER, type StudentFilter } from '@/shared/types/student-filter.types';
import type { PersonRowViewModel } from '../types/person-list.types';
import type { Klasse, Kurs } from '@/shared/types/domain.types';
import { useEffectiveFilter } from '@/shared/composables/useEffectiveFilter';
import { useStudentListStore } from '@/stores/student-list.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';

/** Austauschbare Dienste von {@link useStudentFilters}. */
export interface StudentFiltersDeps {
  readonly cascade?: StudentCascadeService;
  readonly rows?: StudentRowsService;
  readonly statusDefault?: StudentStatusDefaultService;
}

/** Rückgabe von {@link useStudentFilters}. */
export interface StudentFilters {
  readonly filter: ComputedRef<StudentFilter>;
  readonly rows: ComputedRef<PersonRowViewModel[]>;
  /** `true`, sobald eingegrenzt wurde — oder „Alle“ ausdrücklich gewählt ist. */
  readonly hasActiveFilter: ComputedRef<boolean>;
  readonly matchCount: ComputedRef<number>;
  readonly availableKlassen: ComputedRef<Klasse[]>;
  readonly availableKurse: ComputedRef<Kurs[]>;
  /** Setzt einen Filterwert und bereinigt die abhängigen Filter. */
  setFilter<K extends keyof StudentFilter>(key: K, value: StudentFilter[K]): void;
  /** Setzt alle Filter zurück — der Status fällt auf den Standard "Aktiv". */
  resetFilter(): void;
}

type StudentListStore = ReturnType<typeof useStudentListStore>;

/**
 * Hält den aktiven Filter und leitet daraus die anzuzeigenden Zeilen ab.
 *
 * Kataloge (Klassen/Status) kommen aus dem {@link useStudentListStore}. Der
 * Status-Filter wird beim ersten Laden auf "Aktiv" vorbelegt. Der Filter liegt
 * im Store, damit linke Liste und Bearbeiten-Modus denselben teilen (mehrere
 * Composable-Instanzen sind konsistent).
 *
 * Die Freitextsuche ist entprellt, damit die clientseitige Filterung über die
 * komplette Auswahlliste nicht bei jedem Tastendruck läuft (Performance bei
 * großen Schulen; siehe docs/adr/0009). Die Regeln liegen in den Diensten.
 *
 * @param deps - austauschbare Dienste (vor allem für Tests)
 */
export function useStudentFilters(deps: StudentFiltersDeps = {}): StudentFilters {
  const store = useStudentListStore();
  const staging = usePhotoStagingStore();
  const cascade = deps.cascade ?? new StudentCascadeService();
  const rowsService = deps.rows ?? new StudentRowsService();
  const filter = computed<StudentFilter>(() => store.filter);
  const defaultStatusIds = useDefaultStatus(store, deps.statusDefault ?? new StudentStatusDefaultService());
  const effectiveFilter = useEffectiveFilter(filter);

  const hasActiveFilter = computed(() =>
    rowsService.isUnlocked(effectiveFilter.value, staging.isListFromPhotos)
  );
  const rows = useRows(store, staging, rowsService, effectiveFilter);
  return {
    filter,
    rows,
    hasActiveFilter,
    matchCount: computed(() => rows.value.length),
    availableKlassen: computed(() =>
      cascade.availableKlassen(store.catalogs.klassen, store.students, filter.value.idJahrgang)
    ),
    availableKurse: computed(() =>
      cascade.availableKurse(
        store.catalogs.kurse,
        store.students,
        filter.value.idJahrgang,
        filter.value.idKlasse
      )
    ),
    setFilter: (key, value): void =>
      store.setFilter(
        cascade.withChange(store.filter, key, value, { ...store.catalogs, students: store.students })
      ),
    resetFilter: (): void => store.setFilter({ ...EMPTY_FILTER, idsStatus: defaultStatusIds.value }),
  };
}

/** Die gefilterten, sortierten Anzeigezeilen der Schülerliste. */
function useRows(
  store: StudentListStore,
  staging: ReturnType<typeof usePhotoStagingStore>,
  rowsService: StudentRowsService,
  effectiveFilter: ComputedRef<StudentFilter>
): ComputedRef<PersonRowViewModel[]> {
  return computed<PersonRowViewModel[]>(() =>
    rowsService.rows({
      students: store.students,
      filter: effectiveFilter.value,
      klassen: store.catalogs.klassen,
      fotoStatus: store.fotoStatus,
      isListFromPhotos: staging.isListFromPhotos,
      candidateIds: staging.candidateIds,
    })
  );
}

/**
 * Belegt den Status einmalig (global, über das Store-Flag) auf "Aktiv" vor,
 * sobald der Katalog geladen ist. Das Store-Flag verhindert, dass eine zweite
 * Composable-Instanz die bereits getroffene Auswahl wieder überschreibt.
 */
function useDefaultStatus(
  store: StudentListStore,
  service: StudentStatusDefaultService
): ComputedRef<number[]> {
  const defaultStatusIds = computed(() => service.findDefaultStatusIds(store.catalogs.status));
  watch(
    defaultStatusIds,
    (ids) => {
      if (!store.filterInitialized && store.catalogs.status.length > 0) {
        store.setFilter({ ...store.filter, idsStatus: ids });
        store.markFilterInitialized();
      }
    },
    { immediate: true }
  );
  return defaultStatusIds;
}
