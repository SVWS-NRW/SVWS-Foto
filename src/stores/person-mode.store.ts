import { defineStore } from 'pinia';
import type { PersonModus } from '@/shared/types/domain.types';

interface PersonModeState {
  /** Wessen Fotos gerade gepflegt werden. */
  modus: PersonModus;
  /**
   * Ob die Lehrerliste in dieser Sitzung schon geholt wurde.
   *
   * Sie kommt beim **ersten** Wechsel in den Lehrermodus und bleibt dann im
   * Store: Ohne diese Merkung lüde jeder Hin- und Herwechsel das ganze
   * Kollegium samt Bilddaten erneut.
   */
  teacherListLoaded: boolean;
}

/**
 * Der aktive Personenkreis der Sitzung.
 *
 * Ein eigener Store, weil daran mehr hängt als eine Ansicht: Liste, Filter,
 * Kompetenzprüfung und der API-Weg des Speicherns richten sich danach. Die
 * Zuordnungen der Kachelansicht gehören dagegen **nicht** hierher — sie werden
 * beim Wechsel von der Anwendungsschicht verworfen, damit ein Foto nicht
 * versehentlich der falschen Personenliste zugeordnet bleibt.
 */
export const usePersonModeStore = defineStore('personMode', {
  state: (): PersonModeState => ({
    modus: 'schueler',
    teacherListLoaded: false,
  }),
  getters: {
    /** Kurzform für Vorlagen und Bedingungen. */
    isTeacherMode: (state): boolean => state.modus === 'lehrer',
  },
  actions: {
    /** Wechselt den Personenkreis. */
    setModus(modus: PersonModus): void {
      this.modus = modus;
    },

    /** Vermerkt, dass die Lehrerliste geladen ist. */
    markTeacherListLoaded(): void {
      this.teacherListLoaded = true;
    },
  },
});
