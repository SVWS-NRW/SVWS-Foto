import { guards } from './guards';
import type { LehrerListeEintragDaten } from './lehrer.types';

const { number, string, boolean, optional, shape } = guards;

/** Prüft einen Eintrag der Lehrerliste; `id` und `nachname` sind Pflicht. */
export const isLehrerListeEintrag = shape<LehrerListeEintragDaten>({
  id: number,
  kuerzel: optional(string),
  nachname: string,
  vorname: optional(string),
  istAktiv: optional(boolean),
});
