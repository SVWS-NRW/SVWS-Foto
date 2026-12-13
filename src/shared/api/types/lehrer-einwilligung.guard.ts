import { guards } from './guards';
import type { LehrerEinwilligungDaten } from './einwilligungen.types';

const { number, boolean, optional, shape } = guards;

/** Prüft die Einwilligung einer Lehrkraft zu einer Einwilligungsart. */
export const isLehrerEinwilligung = shape<LehrerEinwilligungDaten>({
  idLehrer: optional(number),
  idEinwilligungsart: number,
  istZugestimmt: optional(boolean),
  istAbgefragt: optional(boolean),
});
