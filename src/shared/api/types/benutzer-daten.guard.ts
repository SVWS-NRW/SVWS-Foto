import { guards } from './guards';
import type { BenutzerDatenDaten } from './benutzer.types';

const { number, string, boolean, optional, unknown, shape } = guards;

/** Prüft die Daten des angemeldeten Benutzers; die Kompetenzliste liest der Wrapper tolerant. */
export const isBenutzerDaten = shape<BenutzerDatenDaten>({
  id: optional(number),
  anzeigename: optional(string),
  istAdmin: optional(boolean),
  kompetenzen: unknown,
});
