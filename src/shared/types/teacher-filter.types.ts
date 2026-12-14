/**
 * Welche Lehrkräfte die Liste zeigt.
 *
 * SVWS führt zwei getrennte Kennzeichen: `istAktiv` (gehört zum Kollegium) und
 * `istSichtbar` (soll in den Anwendungen erscheinen). Sie zu einem Schalter zu
 * verschmelzen wäre bequem und falsch — deshalb drei benannte Stufen statt
 * zweier Häkchen.
 */
export type TeacherSichtbarkeit = 'aktiv' | 'sichtbar' | 'alle';

/** Ob nach vorhandenem Foto eingegrenzt wird. */
export type TeacherFotoStatus = 'alle' | 'mit' | 'ohne';

/** Aktive Filter der Lehrer-Filterleiste. Alle Filter wirken clientseitig. */
export interface TeacherFilter {
  /** Freitextsuche über Nachname, Vorname **und** Kürzel. */
  readonly suchtext: string;
  /** `null` = alle Personaltypen (`LEHRER`, `SEKRETARIAT`, …). */
  readonly personalTyp: string | null;
  /** Vorgabe `aktiv`: wer im Kollegium steht und sichtbar sein soll. */
  readonly sichtbarkeit: TeacherSichtbarkeit;
  /**
   * Vorgabe `alle`. Diesen Filter gibt es **nur** im Lehrermodus: Dort steht der
   * Fotostatus des ganzen Bestands nach einem Abruf fest. Im Schülermodus ist er
   * nur für gesehene Zeilen bekannt — ein solcher Filter würde dort lügen.
   */
  readonly fotoStatus: TeacherFotoStatus;
}

/** Vorbelegung der Lehrer-Filterleiste. */
export const EMPTY_TEACHER_FILTER: TeacherFilter = {
  suchtext: '',
  personalTyp: null,
  sichtbarkeit: 'aktiv',
  fotoStatus: 'alle',
};
