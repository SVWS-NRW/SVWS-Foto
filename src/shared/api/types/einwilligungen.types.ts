/** Eine Einwilligungsart des Katalogs (`Einwilligungsart`). */
export interface EinwilligungsartDaten {
  readonly id: number;
  readonly bezeichnung?: string;
  readonly schluessel?: string | null;
  readonly idPersonTyp?: number;
}

/** Eine Einwilligung eines Schülers (`SchuelerEinwilligung`). */
export interface SchuelerEinwilligungDaten {
  readonly idSchueler?: number;
  readonly idEinwilligungsart: number;
  readonly status?: boolean;
  readonly abgefragt?: boolean;
}

/** Eine Einwilligung einer Lehrkraft (`LehrerEinwilligung`) — mit anderen Feldnamen als beim Schüler. */
export interface LehrerEinwilligungDaten {
  readonly idLehrer?: number;
  readonly idEinwilligungsart: number;
  readonly istZugestimmt?: boolean;
  readonly istAbgefragt?: boolean;
}
