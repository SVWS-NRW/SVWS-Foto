import { guards } from './guards';
import type { BenutzerKompetenzGruppeDaten } from './benutzer.types';

const { number, string, optional, shape } = guards;

/** Prüft einen Eintrag der Kompetenzgruppen; nur die `id` ist Pflicht. */
export const isBenutzerKompetenzGruppe = shape<BenutzerKompetenzGruppeDaten>({
  id: number,
  bezeichnung: optional(string),
});
