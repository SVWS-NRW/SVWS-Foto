/**
 * Domänenweite Typen von SVWS Foto.
 *
 * Sie sind bewusst *schmaler* als die Antwortformen des SVWS-Servers
 * (`shared/api/types/`): sie enthalten nur die Felder, die SVWS Foto
 * fachlich benötigt. Die Übersetzung Antwortform -> Domänentyp passiert
 * ausschließlich in den Wrapper-Services unter `shared/api/`.
 */

/**
 * Der Personenkreis, dessen Fotos gerade gepflegt werden.
 *
 * Beide Kreise führen ihr Bild als Base64 in den Stammdaten, unterscheiden sich
 * aber in Endpunkt, Kompetenz und Liste — deshalb ist die Umschaltung ein
 * eigener Zustand und keine Ansichtssache.
 */
export type PersonModus = 'schueler' | 'lehrer';

/**
 * Was Zuordnung, Vorschau und Abgleich von einer Person brauchen — gleich, ob
 * Schülerin oder Lehrkraft.
 *
 * Genau diese vier Angaben verwendet der Abgleich: Name und Vorname für
 * Dateinamen und `Bildimport.txt`, dazu das Geburtsdatum für die `meta.xml`.
 * Das Geschlecht steuert nur die Platzhalter-Silhouette.
 */
export interface PersonEintrag {
  readonly id: number;
  readonly nachname: string;
  readonly vorname: string;
  /** Geschlecht als SVWS-Kürzel (z. B. `m`, `w`, `d`, `x`) für die Platzhalter-Silhouette. */
  readonly geschlecht: string;
  /** ISO-Datum `YYYY-MM-DD` oder `null`, wenn in SVWS nicht gepflegt. */
  readonly geburtsdatum: string | null;
}

/** Ein Schüler der Auswahlliste eines Schuljahresabschnitts. */
export interface SchuelerListeEintrag extends PersonEintrag {
  readonly idKlasse: number;
  readonly idJahrgang: number;
  readonly jahrgang: string;
  /** Schlüssel aus dem Schüler-Status-Katalog (z. B. 2 = Aktiv). */
  readonly status: number;
  /** IDs der Kurse, in denen der Schüler liegt. */
  readonly kurse: readonly number[];
}

/**
 * Eine Lehrkraft der Schule, wie sie die Liste des Lehrermodus braucht.
 *
 * Sie führt Angaben aus **zwei** Quellen: Kürzel und Namen aus der Lehrerliste,
 * Geburtsdatum, Geschlecht, Personaltyp und Sichtbarkeit aus den Stammdaten.
 * Das Paket führt beides zusammen; hier steht nur noch, was die Liste braucht.
 */
export interface LehrerListeEintrag extends PersonEintrag {
  /** Das Kürzel der Lehrkraft, z. B. `MUE` — im Lehrermodus die erste Spalte. */
  readonly kuerzel: string;
  /** Art der Person, z. B. `LEHRER` oder `SEKRETARIAT`. */
  readonly personalTyp: string;
  /** Ob der Eintrag in den Anwendungen sichtbar sein soll. */
  readonly istSichtbar: boolean;
  /** Ob die Lehrkraft aktiv an der Schule ist. */
  readonly istAktiv: boolean;
}

/** Ein Klassen-Eintrag für den Klassenfilter. */
export interface Klasse {
  readonly id: number;
  readonly kuerzel: string;
  readonly bezeichnung: string;
}

/** Ein Jahrgangs-Eintrag für den Jahrgangsfilter. */
export interface Jahrgang {
  readonly id: number;
  readonly kuerzel: string;
  readonly bezeichnung: string;
}

/** Ein Kurs-Eintrag für den (mehrfach wählbaren) Kursfilter. */
export interface Kurs {
  readonly id: number;
  readonly kuerzel: string;
}

/** Ein Eintrag des Schüler-Status-Katalogs (`GET /schule/schueler/status`). */
export interface SchuelerStatus {
  readonly id: number;
  readonly kuerzel: string;
  readonly text: string;
}

/** Ein Schuljahresabschnitt der Schule. */
export interface Schuljahresabschnitt {
  readonly id: number;
  readonly schuljahr: number;
  readonly abschnitt: number;
}

/** Das an einer Person gespeicherte Foto (Base64-JPG) oder `null`. */
export type PersonFoto = string | null;

/** Angemeldeter SVWS-Benutzer inkl. seiner Kompetenz-IDs. */
export interface AngemeldeterBenutzer {
  readonly id: number;
  readonly anzeigename: string;
  readonly istAdmin: boolean;
  readonly kompetenzen: readonly number[];
}

/**
 * Einwilligungsstatus einer Person zu genau einer Einwilligungsart.
 *
 * Die Schnittstelle führt für Lehrkräfte andere Feldnamen
 * (`istZugestimmt`/`istAbgefragt`) als für Schüler (`status`/`abgefragt`); das
 * Paket bildet beides auf diese eine Form ab.
 */
export interface PersonEinwilligung {
  readonly idPerson: number;
  readonly idEinwilligungsart: number;
  readonly status: boolean;
  readonly abgefragt: boolean;
}

/** Katalogeintrag einer Einwilligungsart (z. B. "Verwendung Foto"). */
export interface Einwilligungsart {
  readonly id: number;
  readonly bezeichnung: string;
  readonly schluessel: string;
  /**
   * Für welchen Personenkreis die Art gilt: 1 = Lehrer/Personal, 2 = Schüler,
   * 3 = Erzieher; `null`, wenn die Schule den Typ nicht gepflegt hat.
   *
   * Ohne dieses Feld ließe sich der Katalog nicht trennen — dieselbe Liste
   * enthält beide Sorten, und eine Schülerart am Lehrerbadge auszuwerten
   * lieferte immer „kein Datensatz“.
   */
  readonly idPersonTyp: number | null;
}
