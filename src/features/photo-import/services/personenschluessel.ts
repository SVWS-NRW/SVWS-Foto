/** Die Felder, aus denen sich der Abgleichsschlüssel der `meta.xml` bildet. */
interface Personendaten {
  readonly nachname: string;
  readonly vorname: string;
  readonly geburtsdatum: string | null;
}

/**
 * Bildet den Abgleichsschlüssel `nachname|vorname|geburtsdatum` für die
 * `meta.xml`-Strategie (Handbuch 2.3).
 *
 * Groß-/Kleinschreibung, umgebender Leerraum, mehrfache Leerzeichen und die
 * Unicode-Form (NFD von macOS/ZIP gegenüber NFC) werden ignoriert; darüber
 * hinaus findet **kein** Fuzzy-Matching statt: Weicht ein Name oder das
 * Geburtsdatum von den SVWS-Daten ab, bleibt die Kachel bewusst unzugeordnet
 * (lieber eine manuelle Zuordnung als eine falsche).
 *
 * @param person - Personendaten aus SVWS oder aus der `meta.xml`
 * @returns normalisierter Schlüssel für den Map-Vergleich
 */
export function buildPersonenschluessel(person: Personendaten): string {
  const normalize = (value: string): string =>
    value.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  return [normalize(person.nachname), normalize(person.vorname), person.geburtsdatum ?? ''].join('|');
}
