import { computed, type ComputedRef } from 'vue';
import type { LehrerApiService } from '@/shared/api/lehrer-api.service';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useStudentListStore } from '@/stores/student-list.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import type { PersonEintrag } from '@/shared/types/domain.types';
import type { PersonRowViewModel } from '../types/person-list.types';
import { useStudentList, type StudentList } from './useStudentList';
import { useTeacherList, type TeacherList } from './useTeacherList';
import { useStudentFilters } from './useStudentFilters';
import { useTeacherFilters } from './useTeacherFilters';

interface PersonListDeps {
  lehrerApi?: LehrerApiService;
}

/** Was beide Personenkreise gemeinsam laden und nachschlagen. */
interface PersonListActions {
  /**
   * Lädt den Bestand des aktiven Modus neu.
   *
   * @throws {@link SvwsApiError} wenn die Liste nicht geladen werden kann (`status`
   *         des Servers, `null` ohne Antwort) — so kann
   *         die Anmeldung darauf warten und bei Fehler auf der Anmeldeseite
   *         bleiben.
   */
  load(): Promise<void>;
  /**
   * Lädt den Bestand nur, wenn er noch fehlt — für den Moduswechsel.
   *
   * Ohne diese Prüfung holte jeder Hin- und Herwechsel das ganze Kollegium
   * erneut, samt Bilddaten.
   */
  ensureLoaded(): Promise<void>;
  /** Lädt den Fotostatus der gerade sichtbaren Zeilen nach — nur im Schülermodus nötig. */
  loadFotoStatusFor(ids: readonly number[]): Promise<void>;
  /** Die Person des aktiven Modus zu einer Kennung; `null`, wenn sie nicht (mehr) in der Liste steht. */
  findPerson(id: number | null): PersonEintrag | null;
}

/** Rückgabe von {@link usePersonList}. */
export interface PersonList extends PersonListActions {
  readonly rows: ComputedRef<PersonRowViewModel[]>;
  readonly matchCount: ComputedRef<number>;
  readonly isLoading: ComputedRef<boolean>;
  readonly errorMessage: ComputedRef<string | null>;
  /**
   * Im Lehrermodus **immer** `true`: Die Sperre des Schülermodus schützt vor
   * dem teuren Fotostatus je Zeile — den gibt es hier nicht.
   */
  readonly hasActiveFilter: ComputedRef<boolean>;
  /** Fortschritt des Fotostatus-Nachladens; im Lehrermodus nie ausstehend. */
  readonly photoProgress: ComputedRef<number>;
}

/**
 * Die Liste des **aktiven** Personenkreises — eine Oberfläche für beide.
 *
 * Die Unterschiede bleiben hier und nicht in der Komponente:
 *
 * | | Schülermodus | Lehrermodus |
 * | --- | --- | --- |
 * | Laden | Auswahlliste des Abschnitts + Statuskatalog | ganzes Kollegium, ein Abruf |
 * | Fotostatus | teuer, wird je sichtbarer Zeile nachgeladen | fällt beim Laden mit an |
 * | Sperre | erst nach Eingrenzung Zeilen | keine — der Bestand ist klein |
 *
 * Die modus-eigenen Filterleisten sprechen weiterhin unmittelbar mit
 * {@link useStudentFilters} bzw. {@link useTeacherFilters}; hier steht nur, was
 * für beide gilt.
 *
 * @param deps - austauschbare Abhängigkeiten (vor allem für Tests)
 */
export function usePersonList(deps: PersonListDeps = {}): PersonList {
  const mode = usePersonModeStore();
  const teacherStore = useTeacherListStore();
  const studentList = useStudentList();
  const teacherList = useTeacherList(deps.lehrerApi);
  const studentFilters = useStudentFilters();
  const teacherFilters = useTeacherFilters();
  const jeModus = <T>(lehrer: () => T, schueler: () => T): ComputedRef<T> =>
    computed(() => (mode.isTeacherMode ? lehrer() : schueler()));

  const rows = jeModus(
    () => teacherFilters.rows.value,
    () => studentFilters.rows.value
  );
  return {
    rows,
    matchCount: computed(() => rows.value.length),
    isLoading: jeModus(
      () => teacherStore.isLoading,
      () => studentList.isLoading.value
    ),
    errorMessage: jeModus(
      () => teacherList.errorMessage.value,
      () => studentList.errorMessage.value
    ),
    hasActiveFilter: jeModus(
      () => true,
      () => studentFilters.hasActiveFilter.value
    ),
    photoProgress: jeModus(
      () => 1,
      () => studentList.photoProgress.value
    ),
    ...personListActions(studentList, teacherList),
  };
}

/** Laden und Nachschlagen, je nach aktivem Personenkreis. */
function personListActions(studentList: StudentList, teacherList: TeacherList): PersonListActions {
  const mode = usePersonModeStore();
  const studentStore = useStudentListStore();
  const teacherStore = useTeacherListStore();
  return {
    load: async (): Promise<void> => {
      await (mode.isTeacherMode ? teacherList.load() : studentList.loadWorkspace());
    },
    ensureLoaded: async (): Promise<void> => {
      if (mode.isTeacherMode) {
        await teacherList.ensureLoaded();
      } else if (studentStore.students.length === 0) {
        await studentList.loadWorkspace();
      }
    },
    loadFotoStatusFor: async (ids): Promise<void> => {
      if (!mode.isTeacherMode) {
        await studentList.loadFotoStatusFor(ids);
      }
    },
    findPerson: (id): PersonEintrag | null => {
      if (id === null) {
        return null;
      }
      const bestand: readonly PersonEintrag[] = mode.isTeacherMode
        ? teacherStore.lehrer
        : studentStore.students;
      return bestand.find((entry) => entry.id === id) ?? null;
    },
  };
}
