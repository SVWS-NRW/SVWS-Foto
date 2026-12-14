/** Der Teil der `BenutzerDaten`, den SVWS Foto liest. */
export interface BenutzerDatenDaten {
  readonly id?: number;
  readonly anzeigename?: string;
  readonly istAdmin?: boolean;
  /** Roh; wird mit `listOf(number)` gelesen, `null`-Einträge entfallen. */
  readonly kompetenzen?: unknown;
}

/** Ein Eintrag des Kompetenzkatalogs (`BenutzerKompetenzKatalogEintrag`). */
export interface BenutzerKompetenzDaten {
  readonly id: number;
  readonly gruppe_id?: number;
  readonly bezeichnung?: string;
}

/** Ein Eintrag der Kompetenzgruppen (`BenutzerKompetenzGruppenKatalogEintrag`). */
export interface BenutzerKompetenzGruppeDaten {
  readonly id: number;
  readonly bezeichnung?: string;
}
