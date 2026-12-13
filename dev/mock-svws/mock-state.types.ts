/** Die Fantasiedaten des Mock-SVWS, zur Laufzeit im Speicher gehalten. */

export interface MockPerson {
  readonly id: number;
  /** Base64-JPG; `null`, wenn kein Foto hinterlegt ist. */
  foto: string | null;
}

export interface MockSchueler extends MockPerson {
  readonly nachname: string;
  readonly vorname: string;
  readonly geschlecht: string;
  readonly geburtsdatum: string;
  readonly idKlasse: number;
  readonly idJahrgang: number;
  readonly jahrgang: string;
  readonly status: number;
  readonly kurse: readonly number[];
}

export interface MockLehrer extends MockPerson {
  readonly kuerzel: string;
  readonly nachname: string;
  readonly vorname: string;
  readonly geschlecht: number;
  readonly geburtsdatum: string;
}

/** Alles, was der Mock ausliefert; nur die Fotos ändern sich (per `PATCH`). */
export interface MockState {
  readonly schueler: MockSchueler[];
  readonly lehrer: MockLehrer[];
  readonly kataloge: {
    readonly klassen: readonly unknown[];
    readonly jahrgaenge: readonly unknown[];
    readonly kurse: readonly unknown[];
    readonly status: readonly unknown[];
  };
  readonly einwilligungen: {
    readonly arten: readonly unknown[];
    readonly schueler: Readonly<Record<string, readonly unknown[]>>;
    readonly lehrer: Readonly<Record<string, readonly unknown[]>>;
  };
  readonly benutzer: {
    readonly benutzer: unknown;
    readonly kompetenzen: readonly unknown[];
    readonly kompetenzgruppen: readonly unknown[];
  };
  readonly schule: unknown;
}
