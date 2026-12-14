import { guards } from './guards';
import type { EinwilligungsartDaten } from './einwilligungen.types';

const { number, string, nullable, optional, shape } = guards;

/** Prüft einen Eintrag des Einwilligungsarten-Katalogs. */
export const isEinwilligungsart = shape<EinwilligungsartDaten>({
  id: number,
  bezeichnung: optional(string),
  schluessel: optional(nullable(string)),
  idPersonTyp: optional(number),
});
