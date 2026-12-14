import type { AngemeldeterBenutzer, PersonModus } from '@/shared/types/domain.types';

/** Eingaben des Anmeldedialogs. */
export interface LoginCredentials {
  readonly baseUrl: string;
  readonly schema: string;
  readonly username: string;
  readonly password: string;
  /** Selbstsignierte/nicht vertrauenswürdige TLS-Zertifikate akzeptieren. */
  readonly trustSelfSigned: boolean;
}

/** Ergebnis eines erfolgreichen Logins. */
export interface LoginResult {
  readonly benutzer: AngemeldeterBenutzer;
  /**
   * Je Personenkreis, ob der Benutzer dort Fotos speichern darf — Schüler und
   * Lehrkräfte hängen an **verschiedenen** Kompetenzen und werden deshalb
   * getrennt beantwortet. Wo `false` steht, läuft der Modus im Nur-Lese-Betrieb;
   * steht überall `false`, ist die Anwendung zwecklos (siehe `useAuth`).
   */
  readonly canEditFotos: Readonly<Record<PersonModus, boolean>>;
}

/**
 * Was der Sitzungs-Store von der Anmeldung braucht. Der Store kennt nur diese
 * Form; die Umsetzung (`AuthService` im Feature `auth`) reicht der Aufrufer
 * herein — so importiert kein Store aus `features/`.
 */
export interface SessionAuthenticator {
  login(credentials: LoginCredentials): Promise<LoginResult>;
  logout(): void;
}
