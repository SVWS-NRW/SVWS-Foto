import { guards } from './guards';
import type { KursDatenEintrag } from './schueler.types';

const { string, number, boolean, optional, shape } = guards;

/** Prüft einen Kurs der Auswahlliste; nur die `id` ist Pflicht. */
export const isKursDaten = shape<KursDatenEintrag>({
  id: number,
  kuerzel: optional(string),
  istSichtbar: optional(boolean),
});
