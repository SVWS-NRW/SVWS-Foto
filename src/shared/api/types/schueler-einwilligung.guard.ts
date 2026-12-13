import { guards } from './guards';
import type { SchuelerEinwilligungDaten } from './einwilligungen.types';

const { number, boolean, optional, shape } = guards;

/** Prüft die Einwilligung eines Schülers zu einer Einwilligungsart. */
export const isSchuelerEinwilligung = shape<SchuelerEinwilligungDaten>({
  idSchueler: optional(number),
  idEinwilligungsart: number,
  status: optional(boolean),
  abgefragt: optional(boolean),
});
