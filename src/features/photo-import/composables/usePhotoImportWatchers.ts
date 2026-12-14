import { computed, nextTick, watch, type Ref } from 'vue';
import { scrollIntoViewIfNeeded } from '@/shared/utils/scroll-into-view';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useStudentListStore } from '@/stores/student-list.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { PhotoImportViewService } from '../services/photo-import-view.service';
import type { PhotoImport } from './usePhotoImport';

const view = new PhotoImportViewService();

/**
 * Hält den Foto-Bereich mit der linken Liste in Einklang.
 *
 * - Wechselt der Personenkreis, gehört der gesamte Arbeitsstand zur anderen
 *   Liste: Zuordnungen zeigen auf Kennungen, die dort jemand anderen meinen.
 *   Deshalb wird alles verworfen — Ordner wie Kacheln.
 * - Ändert sich der Filter, während im Bearbeiten-Modus schon Fotos geladen
 *   sind, wird die rechte Seite geleert; der Nutzer lädt dann erneut.
 * - Wurde eine ZEILE geklickt, die zugehörige Kachel aber ist nicht sichtbar,
 *   scrollt der Kachelbereich zu ihr — damit man sie pulsieren sieht.
 *
 * @param photoImport - der Foto-Import des Bereichs
 * @param isEdit - ob der Bearbeiten-Modus aktiv ist
 */
export function usePhotoImportWatchers(
  photoImport: Pick<PhotoImport, 'discardWorkingState' | 'clearLoadedPhotos'>,
  isEdit: Ref<boolean>
): void {
  const personMode = usePersonModeStore();
  const staging = usePhotoStagingStore();
  // Der Filter des **aktiven** Personenkreises — die beiden haben keine Felder
  // gemeinsam, geleert wird die rechte Seite aber bei jeder Änderung.
  const filter = computed(() =>
    personMode.isTeacherMode ? useTeacherListStore().filter : useStudentListStore().filter
  );

  watch(() => personMode.modus, photoImport.discardWorkingState);
  watch(
    filter,
    () => {
      if (view.clearsOnFilterChange(isEdit.value, staging.tiles.length)) {
        photoImport.clearLoadedPhotos();
      }
    },
    { deep: true }
  );
  watch(
    () => staging.focusTick,
    async () => {
      const id = staging.focusPersonId;
      if (id === null || staging.focusOrigin !== 'row') {
        return;
      }
      await nextTick();
      scrollIntoViewIfNeeded(document.querySelector(`[data-assigned-student="${id}"]`));
    }
  );
}
