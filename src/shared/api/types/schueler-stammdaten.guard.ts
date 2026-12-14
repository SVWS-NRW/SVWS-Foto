import { guards } from './guards';
import type { SchuelerStammdatenDaten } from './schueler.types';

const { number, string, nullable, optional, shape } = guards;

/** Prüft die Schülerstammdaten, soweit SVWS Foto sie liest (`id`, `foto`). */
export const isSchuelerStammdaten = shape<SchuelerStammdatenDaten>({
  id: number,
  foto: optional(nullable(string)),
});
