import { guards } from './guards';
import type { LehrerStammdatenDaten } from './lehrer.types';

const { number, string, boolean, nullable, optional, shape } = guards;

/** Prüft die Lehrerstammdaten, soweit SVWS Foto sie liest. */
export const isLehrerStammdaten = shape<LehrerStammdatenDaten>({
  id: number,
  personalTyp: optional(string),
  geschlecht: optional(number),
  geburtsdatum: optional(nullable(string)),
  istSichtbar: optional(boolean),
  foto: optional(nullable(string)),
});
