import { defineStore } from 'pinia';
import { SchuleApiService } from '@/shared/api/schule-api.service';
import type { Schuljahresabschnitt } from '@/shared/types/domain.types';

interface SchoolYearState {
  schulbezeichnung: string;
  abschnitte: Schuljahresabschnitt[];
  idAktiverAbschnitt: number | null;
  isLoading: boolean;
}

/** Hält die Schuljahresabschnitte und den aktuell gewählten Abschnitt. */
export const useSchoolYearStore = defineStore('schoolYear', {
  state: (): SchoolYearState => ({
    schulbezeichnung: '',
    abschnitte: [],
    idAktiverAbschnitt: null,
    isLoading: false,
  }),
  getters: {
    /** Der aktuell gewählte Abschnitt oder `null`, solange nichts geladen ist. */
    aktiverAbschnitt: (state): Schuljahresabschnitt | null =>
      state.abschnitte.find((abschnitt) => abschnitt.id === state.idAktiverAbschnitt) ?? null,
  },
  actions: {
    /** Lädt die Schulstammdaten und wählt den vom Server gemeldeten Abschnitt vor. */
    async load(api: SchuleApiService = new SchuleApiService()): Promise<void> {
      this.isLoading = true;
      try {
        const info = await api.getSchuleInfo();
        this.schulbezeichnung = info.bezeichnung;
        this.abschnitte = [...info.abschnitte];
        this.idAktiverAbschnitt = info.idAktuellerAbschnitt;
      } finally {
        this.isLoading = false;
      }
    },

    /** Wechselt den aktiven Schuljahresabschnitt (die Schülerliste muss neu geladen werden). */
    selectAbschnitt(id: number): void {
      this.idAktiverAbschnitt = id;
    },
  },
});
