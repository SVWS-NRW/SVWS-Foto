import type { PersonModus } from '@/shared/types/domain.types';

/** Wie ein Personenkreis in Meldungen und Beschriftungen heißt. */
export interface PersonBezeichnung {
  /** Fließtext-Plural: „Schüler“ bzw. „Lehrkräfte“. */
  readonly plural: string;
  /** Name der Kennung: „Schüler-ID“ bzw. „Lehrer-ID“. */
  readonly kennung: string;
}

const BEZEICHNUNGEN: Readonly<Record<PersonModus, PersonBezeichnung>> = {
  schueler: { plural: 'Schüler', kennung: 'Schüler-ID' },
  lehrer: { plural: 'Lehrkräfte', kennung: 'Lehrer-ID' },
};

/**
 * Die Benennung eines Personenkreises — die **eine** Stelle, an der sie steht.
 *
 * Ohne sie standen „Schüler“-Texte fest in den Vorlagen und blieben im
 * Lehrermodus stehen („84 Schüler der aktuellen Liste haben ein Foto“,
 * während Lehrkräfte gemeint waren).
 *
 * `plural` und `kennung` sind bewusst getrennt: Im Fließtext heißt es
 * „Lehrkräfte“, die Kennung trägt dagegen den Namen des SVWS-Datenvertrags
 * („Lehrer-ID“) und wird nicht umbenannt.
 *
 * @param modus - der aktive Personenkreis
 */
export function personBezeichnung(modus: PersonModus): PersonBezeichnung {
  return BEZEICHNUNGEN[modus];
}
