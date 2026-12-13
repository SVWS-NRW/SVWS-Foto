/**
 * Antwortformen der Schüler-Endpunkte — nur die Felder, die SVWS Foto nutzt,
 * in der Schreibweise der OpenAPI-Beschreibung des SVWS-Servers.
 *
 * Listen und Kataloge sind tolerant: Einträge ohne `id` entfallen, fehlende
 * Textfelder werden im Wrapper mit Vorgaben aufgefüllt. Listen in Objekten
 * stehen hier als `unknown` und werden im Wrapper mit `guards.listOf` gelesen.
 */

/** Ein Schüler der Auswahlliste (`SchuelerListeEintrag`). */
export interface SchuelerListeEintragDaten {
  readonly id: number;
  readonly nachname?: string;
  readonly vorname?: string;
  readonly geschlecht?: string;
  readonly geburtsdatum?: string | null;
  readonly idKlasse?: number;
  readonly idJahrgang?: number;
  readonly jahrgang?: string;
  readonly status?: number;
  /** Kurs-IDs; roh, wird mit `listOf(number)` gelesen. */
  readonly kurse?: unknown;
}

/** Eine Klasse der Auswahlliste (`KlassenDaten`). */
export interface KlassenDatenEintrag {
  readonly id: number;
  readonly kuerzel?: string | null;
  readonly beschreibung?: string;
}

/** Ein Kurs der Auswahlliste (`KursDaten`). */
export interface KursDatenEintrag {
  readonly id: number;
  readonly kuerzel?: string;
  readonly istSichtbar?: boolean;
}

/** Ein Jahrgang der Auswahlliste (`JahrgangsDaten`). */
export interface JahrgangsDatenEintrag {
  readonly id: number;
  readonly kuerzel?: string | null;
  readonly bezeichnung?: string | null;
  readonly istSichtbar?: boolean;
}

/** Die Auswahlliste eines Abschnitts samt Katalogen (`SchuelerListe`); die Listen sind roh. */
export interface SchuelerListeDaten {
  readonly schueler?: unknown;
  readonly klassen?: unknown;
  readonly kurse?: unknown;
  readonly jahrgaenge?: unknown;
}

/** Der Teil der `SchuelerStammdaten`, den SVWS Foto liest. */
export interface SchuelerStammdatenDaten {
  readonly id: number;
  /** Base64-JPG; `null` oder fehlend, wenn kein Foto hinterlegt ist. */
  readonly foto?: string | null;
}

/** Ein Eintrag des Statuskatalogs (`SchuelerStatusKatalogEintrag`). */
export interface SchuelerStatusDaten {
  readonly id: number;
  readonly kuerzel?: string;
  readonly text?: string;
}
