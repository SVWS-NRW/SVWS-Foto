import { guards } from './guards';
import type { SchuelerListeEintragDaten } from './schueler.types';

const { string, number, optional, nullable, unknown, shape } = guards;

/** Prüft einen Schüler der Auswahlliste; nur die `id` ist Pflicht, alles andere bekommt im Wrapper Vorgaben. */
export const isSchuelerListeEintrag = shape<SchuelerListeEintragDaten>({
  id: number,
  nachname: optional(string),
  vorname: optional(string),
  geschlecht: optional(string),
  geburtsdatum: optional(nullable(string)),
  idKlasse: optional(number),
  idJahrgang: optional(number),
  jahrgang: optional(string),
  status: optional(number),
  kurse: unknown,
});
