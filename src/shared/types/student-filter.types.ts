/** Aktive Filter der Filterleiste. Alle Filter wirken clientseitig. */
export interface StudentFilter {
  /** Mehrfachauswahl der Schüler-Status; Default ist "Aktiv". Leer = alle. */
  readonly idsStatus: readonly number[];
  /** `null` = alle Jahrgänge. */
  readonly idJahrgang: number | null;
  /** `null` = alle Klassen. */
  readonly idKlasse: number | null;
  /** `null` = alle Kurse (Einzelauswahl wie Jahrgang/Klasse). */
  readonly idKurs: number | null;
  /** Freitextsuche über Vor- und Nachname. */
  readonly suchtext: string;
  /**
   * Zeigt die Liste **ohne** Eingrenzung — die bewusste Entscheidung, die
   * ganze Schule zu laden.
   *
   * Ohne dieses Kennzeichen bleibt die Liste leer, bis über Suche, Jahrgang,
   * Klasse oder Kurs eingegrenzt wurde: Am Fotostatus hängt je sichtbarer
   * Zeile ein Serverabruf mit Bilddaten. Wer das trotzdem will, schaltet es
   * hier ein; die übrigen Filter wirken weiterhin.
   */
  readonly showAll: boolean;
}

/** Leerer Filter ohne jede Einschränkung. */
export const EMPTY_FILTER: StudentFilter = {
  idsStatus: [],
  idJahrgang: null,
  idKlasse: null,
  idKurs: null,
  suchtext: '',
  showAll: false,
};
