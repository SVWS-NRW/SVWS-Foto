import { computed, ref, type ComputedRef, type Ref } from 'vue';
import { LehrerApiService } from '@/shared/api/lehrer-api.service';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';

/** Rückgabe von {@link useTeacherList}. */
export interface TeacherList {
  readonly isLoading: ComputedRef<boolean>;
  readonly errorMessage: Ref<string | null>;
  /** Lädt alle Lehrkräfte samt Fotostatus; wirft bei Fehlschlag weiter. */
  load(): Promise<void>;
  /** Lädt nur, wenn der Bestand noch fehlt. */
  ensureLoaded(): Promise<void>;
}

/**
 * Lädt den Bestand des Kollegiums in den {@link useTeacherListStore}.
 *
 * Gegenstück zu {@link ./useStudentList.ts | useStudentList} — nur viel kürzer:
 * Es gibt keinen Abschnitt, keine Kataloge und kein Nachladen des Fotostatus.
 * Ein Abruf liefert alles, was die Liste braucht.
 *
 * Bewusst **ohne** Filterlogik, damit die Anmeldung den Bestand laden kann,
 * ohne die Filter-Composables (und deren Entprellung) in einen Kontext ohne
 * Vue-Scope zu ziehen.
 */
export function useTeacherList(api: LehrerApiService = new LehrerApiService()): TeacherList {
  const store = useTeacherListStore();
  const mode = usePersonModeStore();
  const errors = new ApiErrorMessageService();

  const errorMessage = ref<string | null>(null);
  const isLoading = computed(() => store.isLoading);

  /**
   * Lädt alle Lehrkräfte samt Fotostatus.
   *
   * @throws {@link SvwsApiError} wenn der Bestand nicht geladen werden kann (`status`
   *         des Servers, `null` ohne Antwort) — die
   *         Anmeldung wartet darauf und bleibt bei Fehler auf der Anmeldeseite.
   */
  async function load(): Promise<void> {
    errorMessage.value = null;
    try {
      await store.load(api);
      mode.markTeacherListLoaded();
    } catch (cause: unknown) {
      errorMessage.value = errors.toMessage(cause);
      throw cause;
    }
  }

  /**
   * Lädt nur, wenn der Bestand noch fehlt — für den Moduswechsel.
   *
   * Ein **Fehlschlag zählt nicht als geladen**: Sonst bliebe die Liste für den
   * Rest der Sitzung leer, ohne dass ein zweiter Versuch möglich wäre.
   */
  async function ensureLoaded(): Promise<void> {
    if (!mode.teacherListLoaded) {
      await load();
    }
  }

  return { isLoading, errorMessage, load, ensureLoaded };
}
