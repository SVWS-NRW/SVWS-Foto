import { guards } from './guards';
import type { SchuljahresabschnittDaten } from './schule.types';

const { number, optional, shape } = guards;

/** Prüft einen Schuljahresabschnitt; nur die `id` ist Pflicht. */
export const isSchuljahresabschnitt = shape<SchuljahresabschnittDaten>({
  id: number,
  schuljahr: optional(number),
  abschnitt: optional(number),
});
