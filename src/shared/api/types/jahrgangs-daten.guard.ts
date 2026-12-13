import { guards } from './guards';
import type { JahrgangsDatenEintrag } from './schueler.types';

const { string, number, boolean, optional, nullable, shape } = guards;

/** Prüft einen Jahrgang der Auswahlliste; nur die `id` ist Pflicht. */
export const isJahrgangsDaten = shape<JahrgangsDatenEintrag>({
  id: number,
  kuerzel: optional(nullable(string)),
  bezeichnung: optional(nullable(string)),
  istSichtbar: optional(boolean),
});
