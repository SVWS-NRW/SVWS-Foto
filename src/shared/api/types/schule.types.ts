/** Ein Schuljahresabschnitt der Schulstammdaten (`Schuljahresabschnitt`). */
export interface SchuljahresabschnittDaten {
  readonly id: number;
  readonly schuljahr?: number;
  readonly abschnitt?: number;
}

/** Der Teil der `SchuleStammdaten`, den SVWS Foto liest. */
export interface SchuleStammdatenDaten {
  readonly bezeichnung1?: string;
  readonly schulNr?: number;
  readonly idSchuljahresabschnitt?: number;
  /** Roh; wird mit `listOf` gelesen, Einträge ohne `id` entfallen. */
  readonly abschnitte?: unknown;
}
