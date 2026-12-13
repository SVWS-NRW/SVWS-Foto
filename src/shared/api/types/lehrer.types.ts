/**
 * Antwortformen der Lehrer-Endpunkte — nur die genutzten Felder, in der
 * Schreibweise der OpenAPI-Beschreibung des SVWS-Servers.
 */

/** Ein Eintrag der Lehrerliste (`LehrerListeEintrag`). */
export interface LehrerListeEintragDaten {
  readonly id: number;
  readonly kuerzel?: string;
  readonly nachname: string;
  readonly vorname?: string;
  readonly istAktiv?: boolean;
}

/** Der Teil der `LehrerStammdaten`, den SVWS Foto liest. */
export interface LehrerStammdatenDaten {
  readonly id: number;
  readonly personalTyp?: string;
  /** Geschlechtskennzahl des Katalogs: 3 = m, 4 = w, 5 = d, 6 = x. */
  readonly geschlecht?: number;
  readonly geburtsdatum?: string | null;
  readonly istSichtbar?: boolean;
  /** Base64-JPG; `null` oder fehlend, wenn kein Foto hinterlegt ist. */
  readonly foto?: string | null;
}
