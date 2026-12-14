import { defineStore } from 'pinia';
import type { LoginCredentials, SessionAuthenticator } from '@/shared/types/login.types';
import type { AngemeldeterBenutzer, PersonModus } from '@/shared/types/domain.types';
import { usePersonModeStore } from './person-mode.store';
import { usePhotoStagingStore } from './photo-staging.store';
import { useStudentListStore } from './student-list.store';
import { useTeacherListStore } from './teacher-list.store';
import { useSchoolYearStore } from './school-year.store';

interface SessionState {
  benutzer: AngemeldeterBenutzer | null;
  /** Aktives Datenbankschema (Mandant) der laufenden Sitzung. */
  schema: string | null;
  /**
   * Schreibrecht **je Personenkreis** — Schüler und Lehrkräfte hängen an
   * verschiedenen SVWS-Kompetenzen. Wer nur eine davon hat, arbeitet im anderen
   * Modus im Nur-Lese-Betrieb.
   */
  rechte: Record<PersonModus, boolean>;
}

/** Hält den angemeldeten Benutzer und dessen Schreibberechtigungen. */
export const useSessionStore = defineStore('session', {
  state: (): SessionState => ({
    benutzer: null,
    schema: null,
    rechte: { schueler: false, lehrer: false },
  }),
  getters: {
    isAuthenticated: (state): boolean => state.benutzer !== null,
    anzeigename: (state): string => state.benutzer?.anzeigename ?? '',

    /**
     * Darf im **aktiven** Modus geschrieben werden?
     *
     * Die Oberfläche fragt fast immer nach dem aktiven Modus; deshalb bleibt
     * dieser Name die kurze Antwort und der Modus kommt aus dem Store, statt
     * jede Schaltfläche ihn selbst nachschlagen zu lassen.
     */
    canEditFotos(state): boolean {
      return state.rechte[usePersonModeStore().modus];
    },

    /** Ob überhaupt irgendwo geschrieben werden darf — die Hürde der Anmeldung. */
    canEditAnywhere: (state): boolean => state.rechte.schueler || state.rechte.lehrer,

    /** Schreibrecht eines bestimmten Personenkreises (für den Umschalter). */
    canEdit:
      (state) =>
      (modus: PersonModus): boolean =>
        state.rechte[modus],
  },
  actions: {
    /**
     * Meldet den Benutzer an und übernimmt das Ergebnis in den Zustand.
     *
     * @param credentials - validierte Zugangsdaten
     * @param auth - führt die Anmeldung aus (im Betrieb der `AuthService`)
     * @throws {@link SvwsApiError} wenn die Anmeldung scheitert — `status` 401/403
     *         bei abgelehnten Zugangsdaten, `null` ohne Antwort des Servers
     */
    async login(credentials: LoginCredentials, auth: SessionAuthenticator): Promise<void> {
      const result = await auth.login(credentials);
      this.benutzer = result.benutzer;
      this.schema = credentials.schema;
      this.rechte = { ...result.canEditFotos };
    },

    /**
     * Meldet den Benutzer ab und verwirft den **gesamten** Arbeitsstand:
     * Kacheln mit Zuordnungen und Löschmarkierungen, Personenlisten, Schuljahr
     * und Personenkreis. Bliebe davon etwas stehen, landete es nach der
     * nächsten Anmeldung — womöglich an einer anderen Schule — bei den
     * Personen mit denselben IDs.
     *
     * @param auth - verwirft die Verbindung (im Betrieb der `AuthService`)
     */
    logout(auth: SessionAuthenticator): void {
      auth.logout();
      usePhotoStagingStore().reset();
      useStudentListStore().$reset();
      useTeacherListStore().$reset();
      useSchoolYearStore().$reset();
      usePersonModeStore().$reset();
      this.$reset();
    },
  },
});
