import { guards } from './guards';
import type { SchuelerStatusDaten } from './schueler.types';

const { number, string, optional, shape } = guards;

/** Prüft einen Eintrag des Schüler-Statuskatalogs; nur die `id` ist Pflicht. */
export const isSchuelerStatus = shape<SchuelerStatusDaten>({
  id: number,
  kuerzel: optional(string),
  text: optional(string),
});
