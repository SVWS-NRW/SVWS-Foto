import { computed, type ComputedRef } from 'vue';
import { TeacherFilterService } from '../services/teacher-filter.service';
import { EMPTY_TEACHER_FILTER, type TeacherFilter } from '@/shared/types/teacher-filter.types';
import type { PersonRowViewModel } from '../types/person-list.types';
import { useEffectiveFilter } from '@/shared/composables/useEffectiveFilter';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';

/** Rückgabe von {@link useTeacherFilters}. */
export interface TeacherFilters {
  readonly filter: ComputedRef<TeacherFilter>;
  readonly rows: ComputedRef<PersonRowViewModel[]>;
  readonly matchCount: ComputedRef<number>;
  readonly availablePersonalTypen: ComputedRef<string[]>;
  /** Aktualisiert einen einzelnen Filterwert. */
  setFilter<K extends keyof TeacherFilter>(key: K, value: TeacherFilter[K]): void;
  /** Setzt alle Filter auf die Vorgabe zurück (aktive und sichtbare Lehrkräfte). */
  resetFilter(): void;
}

/**
 * Hält den Lehrer-Filter und leitet daraus die anzuzeigenden Zeilen ab.
 *
 * Gegenstück zu {@link ./useStudentFilters.ts | useStudentFilters}, mit zwei
 * bewussten Unterschieden:
 *
 * - **Keine Sperre.** Die Liste zeigt sofort den ganzen Bestand; der teure
 *   Fotostatus kam bereits mit dem Laden.
 * - **Keine Kaskade.** Es gibt keine Jahrgang→Klasse→Kurs-Abhängigkeit; die
 *   Filter stehen unabhängig nebeneinander.
 *
 * Die Freitextsuche bleibt entprellt: Das Kollegium ist zwar klein, aber die
 * Zeilenberechnung hängt an jedem Tastendruck. Der Filter liegt im Store,
 * damit linke Liste und Bearbeiten-Modus denselben teilen.
 *
 * @param filterService - Filterregeln (vor allem für Tests austauschbar)
 */
export function useTeacherFilters(
  filterService: TeacherFilterService = new TeacherFilterService()
): TeacherFilters {
  const store = useTeacherListStore();
  const staging = usePhotoStagingStore();
  const filter = computed<TeacherFilter>(() => store.filter);
  const effectiveFilter = useEffectiveFilter(filter);

  const rows = computed<PersonRowViewModel[]>(() => {
    // „Liste aus den Fotos“: Die übrigen Filter sind dann wirkungslos — die
    // geladenen Fotos geben die Auswahl vor, nicht die Filterleiste.
    const gefiltert = staging.isListFromPhotos
      ? store.lehrer.filter((lehrkraft) => staging.candidateIds.includes(lehrkraft.id))
      : filterService.apply(store.lehrer, effectiveFilter.value, store.fotoStatus);
    return filterService.toRows(filterService.sortByNachname(gefiltert), store.fotoStatus);
  });

  return {
    filter,
    rows,
    matchCount: computed(() => rows.value.length),
    availablePersonalTypen: computed(() => filterService.availablePersonalTypen(store.lehrer)),
    setFilter: (key, value): void => store.setFilter({ ...store.filter, [key]: value }),
    resetFilter: (): void => store.setFilter({ ...EMPTY_TEACHER_FILTER }),
  };
}
