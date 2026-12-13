import { guards } from './guards';
import type { SchuelerListeDaten } from './schueler.types';

const { unknown, shape } = guards;

/**
 * Prüft die Auswahlliste eines Abschnitts auf oberster Ebene: ein Objekt. Die vier
 * Listen liest der Wrapper tolerant (`guards.listOf`) mit den Eintrags-Guards.
 */
export const isSchuelerListe = shape<SchuelerListeDaten>({
  schueler: unknown,
  klassen: unknown,
  kurse: unknown,
  jahrgaenge: unknown,
});
