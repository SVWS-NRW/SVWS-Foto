import { defineStore } from 'pinia';
import { LehrerApiService } from '@/shared/api/lehrer-api.service';
import type { LehrerListeEintrag, PersonEintrag } from '@/shared/types/domain.types';
import { EMPTY_TEACHER_FILTER, type TeacherFilter } from '@/shared/types/teacher-filter.types';

interface TeacherListState {
  lehrer: LehrerListeEintrag[];
  /** IDs der Lehrkräfte, an denen bereits ein Foto in SVWS gespeichert ist. */
  personIdsWithPhoto: number[];
  /**
   * Zähler, der bei jeder Änderung eines gespeicherten Fotos steigt. Die
   * Vorschau hängt sich daran, um nach dem Bearbeiten neu zu laden.
   */
  fotoVersion: number;
  isLoading: boolean;
  /** Aktiver Filter der Lehrerliste — geteilt zwischen Liste und Bearbeiten-Modus. */
  filter: TeacherFilter;
}

/**
 * Der Bestand des Kollegiums samt Fotostatus.
 *
 * **Der wesentliche Unterschied zum Schüler-Store:** Der Fotostatus wird hier
 * nicht nachgeladen, sondern kommt mit der Liste. `POST /lehrer/stammdaten`
 * liefert die Bilder ohnehin mit; für ein Kollegium ist das ein Abruf statt
 * vieler Blöcke. Es gibt deshalb weder eine Merkliste geprüfter IDs noch eine
 * Sperre „erst eingrenzen“.
 *
 * Wie dort: Der Store hält nur Zustand, gerechnet wird im
 * {@link ../features/person-list/services/teacher-filter.service.ts | TeacherFilterService}.
 */
export const useTeacherListStore = defineStore('teacherList', {
  state: (): TeacherListState => ({
    lehrer: [],
    personIdsWithPhoto: [],
    fotoVersion: 0,
    isLoading: false,
    filter: { ...EMPTY_TEACHER_FILTER },
  }),
  getters: {
    /** Die Personen der Liste (gemeinsame Sicht mit dem Schüler-Store, siehe `person-list.facade`). */
    persons: (state): readonly PersonEintrag[] => state.lehrer,
    /** Schnelle Nachschlagemenge für das Foto-Statusicon. */
    fotoStatus: (state): ReadonlySet<number> => new Set(state.personIdsWithPhoto),
  },
  actions: {
    /**
     * Lädt alle Lehrkräfte der Schule samt Fotostatus.
     *
     * @param api - Zugriff auf die Lehrerdaten
     * @throws {@link SvwsApiError} wenn der Bestand nicht geladen werden kann —
     *         `status` des Servers, `null` ohne Antwort
     */
    async load(api: LehrerApiService = new LehrerApiService()): Promise<void> {
      this.isLoading = true;
      try {
        const liste = await api.getLehrerListe();
        this.lehrer = liste.lehrer;
        this.personIdsWithPhoto = liste.personIdsWithPhoto;
      } finally {
        this.isLoading = false;
      }
    },

    /** Ersetzt den aktiven Filter. */
    setFilter(filter: TeacherFilter): void {
      this.filter = filter;
    },

    /** Vermerkt, dass eine Lehrkraft jetzt ein gespeichertes Foto besitzt. */
    markHasFoto(idLehrer: number): void {
      if (!this.personIdsWithPhoto.includes(idLehrer)) {
        this.personIdsWithPhoto.push(idLehrer);
      }
      this.fotoVersion += 1;
    },

    /** Vermerkt, dass das gespeicherte Foto einer Lehrkraft gelöscht wurde. */
    markHasNoFoto(idLehrer: number): void {
      this.personIdsWithPhoto = this.personIdsWithPhoto.filter((id) => id !== idLehrer);
      this.fotoVersion += 1;
    },
  },
});
