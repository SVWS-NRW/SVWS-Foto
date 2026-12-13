import { guards } from './guards';
import type { SchuleStammdatenDaten } from './schule.types';

const { string, number, optional, unknown, shape } = guards;

/** Prüft die Schulstammdaten auf oberster Ebene; die Abschnitte liest der Wrapper tolerant. */
export const isSchuleStammdaten = shape<SchuleStammdatenDaten>({
  bezeichnung1: optional(string),
  schulNr: optional(number),
  idSchuljahresabschnitt: optional(number),
  abschnitte: unknown,
});
