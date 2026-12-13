import type { SchuelerListeEintrag } from '@/shared/types/domain.types';

/**
 * Baut einen Eintrag der Schüler-Auswahlliste für Tests; nur die genannten
 * Felder weichen von der Vorgabe ab.
 *
 * @param overrides - abweichende Felder
 */
export function schuelerEintrag(overrides: Partial<SchuelerListeEintrag>): SchuelerListeEintrag {
  return {
    id: 1,
    nachname: 'Mustermann',
    vorname: 'Max',
    geschlecht: 'd',
    geburtsdatum: '1995-03-12',
    idKlasse: 10,
    idJahrgang: 5,
    jahrgang: '05',
    status: 2,
    kurse: [],
    ...overrides,
  };
}
