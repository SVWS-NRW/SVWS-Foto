import { guards } from './guards';
import type { KlassenDatenEintrag } from './schueler.types';

const { string, number, optional, nullable, shape } = guards;

/** Prüft eine Klasse der Auswahlliste; nur die `id` ist Pflicht. */
export const isKlassenDaten = shape<KlassenDatenEintrag>({
  id: number,
  kuerzel: optional(nullable(string)),
  beschreibung: optional(string),
});
