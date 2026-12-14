import { ref, computed, type ComputedRef, type Ref } from 'vue';
import { SchuelerStatusApiService } from '@/shared/api/schueler-status-api.service';
import { FotoStatusService } from '../services/foto-status.service';
import { useStudentListStore } from '@/stores/student-list.store';
import { useSchoolYearStore } from '@/stores/school-year.store';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';

interface StudentListDeps {
  statusApi?: SchuelerStatusApiService;
  fotoStatus?: FotoStatusService;
}

type StudentListStore = ReturnType<typeof useStudentListStore>;

/** Laden der Schülerliste und ihrer Kataloge. */
interface WorkspaceLoader {
  readonly isLoading: Ref<boolean>;
  readonly errorMessage: Ref<string | null>;
  /**
   * Lädt Schülerliste und Kataloge des aktiven Abschnitts.
   *
   * @throws {@link SvwsApiError} (`status` des Servers, `null` ohne Antwort), wenn
   *         die kritischen Daten (Liste/Kataloge) nicht
   *         geladen werden können — so kann der Login darauf warten und bei
   *         Fehler auf der Anmeldeseite bleiben.
   */
  loadWorkspace(): Promise<void>;
}

/** Nachladen des Fotostatus für sichtbare Zeilen. */
interface FotoStatusLoader {
  readonly photoProgress: Ref<number>;
  /**
   * Lädt den Fotostatus der übergebenen Schüler nach — gedacht für die gerade
   * sichtbaren, gefilterten Zeilen.
   *
   * @param ids - IDs der anzuzeigenden Schüler
   */
  loadFotoStatusFor(ids: readonly number[]): Promise<void>;
}

/** Rückgabe von {@link useStudentList}. */
export interface StudentList extends WorkspaceLoader, FotoStatusLoader {
  readonly kataloge: ComputedRef<StudentListStore['catalogs']>;
  readonly isEmpty: ComputedRef<boolean>;
}

/**
 * Lädt Schülerliste und Filterkataloge eines Abschnitts in den Store und stellt
 * Loading-/Fehlerzustand für das Schülerlisten-Panel bereit.
 *
 * Klassen/Jahrgänge/Kurse kommen bereits mit der Auswahlliste (`store.load`);
 * separat geladen wird nur noch der Status-Katalog. Die Ergebnisse liegen im
 * {@link useStudentListStore}, damit sie den Wechsel von der Anmeldung in den
 * Arbeitsbereich überdauern.
 *
 * Der **Fotostatus gehört bewusst nicht dazu**: er ist mit Abstand der teuerste
 * Teil (siehe {@link FotoStatusService}) und wird über `loadFotoStatusFor` erst
 * für die tatsächlich angezeigten Zeilen nachgeladen. Vorher wartete die
 * Anmeldung auf den Fotostatus der ganzen Schule.
 *
 * @param deps - austauschbare Dienste (vor allem für Tests)
 */
export function useStudentList(deps: StudentListDeps = {}): StudentList {
  const store = useStudentListStore();
  const workspace = useWorkspaceLoader(store, deps.statusApi ?? new SchuelerStatusApiService());
  return {
    kataloge: computed(() => store.catalogs),
    isEmpty: computed(() => !workspace.isLoading.value && store.students.length === 0),
    ...workspace,
    ...useFotoStatusLoader(store, deps.fotoStatus ?? new FotoStatusService()),
  };
}

function useWorkspaceLoader(store: StudentListStore, statusApi: SchuelerStatusApiService): WorkspaceLoader {
  const schoolYear = useSchoolYearStore();
  const errors = new ApiErrorMessageService();
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);

  async function loadWorkspace(): Promise<void> {
    const idAbschnitt = schoolYear.idAktiverAbschnitt;
    if (idAbschnitt === null) {
      return;
    }
    isLoading.value = true;
    errorMessage.value = null;
    try {
      // Auswahlliste (inkl. Klassen/Jahrgänge/Kurse) und Status-Katalog parallel.
      await Promise.all([store.load(idAbschnitt), loadStatusKatalog()]);
    } catch (cause: unknown) {
      errorMessage.value = errors.toMessage(cause);
      throw cause;
    } finally {
      isLoading.value = false;
    }
  }

  async function loadStatusKatalog(): Promise<void> {
    store.setStatusKatalog(await statusApi.getStatusKatalog());
  }

  return { isLoading, errorMessage, loadWorkspace };
}

/**
 * Bereits abgefragte IDs werden übersprungen, und ein überholter Aufruf (der
 * Anwender hat weitergefiltert) schreibt sein Ergebnis nicht mehr in den
 * Fortschritt zurück. Ein Fehlschlag bleibt still: die Ampel-Spalte ist
 * Beiwerk und darf die Liste nicht stören.
 */
function useFotoStatusLoader(
  store: StudentListStore,
  fotoStatusService: FotoStatusService
): FotoStatusLoader {
  const photoProgress = ref(1);
  /** Laufende Nummer der jüngsten Fotostatus-Abfrage; ältere gelten als überholt. */
  let fotoStatusRun = 0;

  async function loadFotoStatusFor(ids: readonly number[]): Promise<void> {
    const offen = ids.filter((id) => !store.fotoGeprueft.has(id));
    if (offen.length === 0) {
      return;
    }
    const run = ++fotoStatusRun;
    photoProgress.value = 0;
    try {
      const withPhoto = await fotoStatusService.loadPersonIdsWithPhoto(offen, (value) => {
        if (run === fotoStatusRun) {
          photoProgress.value = value;
        }
      });
      store.mergeFotoStatus(offen, withPhoto);
    } catch {
      // Der Foto-Status ist nur die Ampel-Spalte; sein Fehlschlag darf das
      // Laden der Schülerliste nicht verhindern.
    } finally {
      if (run === fotoStatusRun) {
        photoProgress.value = 1;
      }
    }
  }

  return { photoProgress, loadFotoStatusFor };
}
