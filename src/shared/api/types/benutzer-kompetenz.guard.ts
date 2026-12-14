import { guards } from './guards';
import type { BenutzerKompetenzDaten } from './benutzer.types';

const { number, string, optional, shape } = guards;

/** Prüft einen Eintrag des Kompetenzkatalogs; nur die `id` ist Pflicht. */
export const isBenutzerKompetenz = shape<BenutzerKompetenzDaten>({
  id: number,
  gruppe_id: optional(number),
  bezeichnung: optional(string),
});
