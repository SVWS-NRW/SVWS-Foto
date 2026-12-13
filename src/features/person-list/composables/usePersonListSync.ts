import { onMounted, watch, type Ref } from 'vue';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useSchoolYearStore } from '@/stores/school-year.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import type { PersonRowViewModel } from '../types/person-list.types';
import type { PersonList } from './usePersonList';

/** Was der Abgleich von der Liste braucht. */
export interface PersonListSyncTarget extends Pick<
  PersonList,
  'load' | 'ensureLoaded' | 'loadFotoStatusFor'
> {
  /** Die gerade sichtbaren, gefilterten Zeilen. */
  readonly rows: Readonly<Ref<readonly PersonRowViewModel[]>>;
}

/**
 * Hält den Bestand der Personenliste aktuell.
 *
 * - Die Erstdaten lädt bereits die Anmeldung (all-or-nothing); hier wird nur
 *   nachgeladen, falls der Bestand fehlt — und bei jedem Abschnittswechsel.
 * - Der Fotostatus ist im Schülermodus teuer (ein Batch-Request je 50 Schüler,
 *   mit Bilddaten) und wird deshalb erst für die **sichtbaren** Zeilen
 *   nachgeladen. Im Lehrermodus kam er bereits mit der Liste.
 * - Eine Markierung, deren Person die Filterung nicht mehr zeigt, fällt — sonst
 *   stünde oben weiter das Foto einer unsichtbaren Zeile.
 *
 * @param personList - die Liste des aktiven Personenkreises
 */
export function usePersonListSync(personList: PersonListSyncTarget): void {
  const mode = usePersonModeStore();
  const schoolYear = useSchoolYearStore();
  const staging = usePhotoStagingStore();

  onMounted(() => void personList.ensureLoaded().catch(() => undefined));
  watch(
    () => schoolYear.idAktiverAbschnitt,
    () => {
      // Der Abschnitt betrifft nur die Schülerliste; das Kollegium hängt nicht
      // am Schuljahr und würde sonst ohne Anlass erneut geladen.
      if (!mode.isTeacherMode) {
        void personList.load().catch(() => undefined);
      }
    }
  );
  watch(
    personList.rows,
    (visibleRows) => {
      const ids = visibleRows.map((row) => row.id);
      void personList.loadFotoStatusFor(ids);
      staging.keepOnlyVisibleSelection(ids);
    },
    { immediate: true }
  );
}
