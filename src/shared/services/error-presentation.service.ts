/** Eine Fehlermeldung, aufgeteilt in Kurzfassung und vollständigen Text. */
export interface ErrorPresentation {
  /** Ein Satz, der sagt, was nicht geklappt hat — ohne technische Zusätze. */
  readonly headline: string;
  /**
   * Die unveränderte Originalmeldung mit allen Details (URL, Ursache,
   * Handlungshinweise) oder `null`, wenn sie nichts über die Kurzfassung
   * hinaus sagt.
   */
  readonly details: string | null;
}

/** Klammerzusätze wie ` (https://…)` oder ` (Failed to fetch)`. */
const KLAMMERZUSATZ = /\s*\([^)]*\)/g;

/** Der erste Satz — ein Satzzeichen zählt nur, wenn Leerraum oder Ende folgt. */
const FIRST_SENTENCE = /^.*?[.!?](?=\s|$)/;

/**
 * Bereitet eine Fehlermeldung für die Anzeige auf: vorn eine Kurzfassung, die
 * in eine Zeile passt, dahinter auf Wunsch der vollständige Text.
 *
 * Hintergrund: Die Meldungen des SVWS-Zugriffs nennen bewusst auch URL,
 * Ursache und Abhilfe — das ist im Fehlerfall wertvoll, füllt als Fließtext
 * aber den halben Anmeldedialog. Diese Klasse trennt deshalb die Aussage vom
 * Beleg, statt die Meldungen zu kürzen: Es geht nichts verloren, es steht nur
 * nicht mehr alles gleichzeitig da.
 */
export class ErrorPresentationService {
  /**
   * Teilt eine Meldung in Kurzfassung und Details.
   *
   * @param message - vollständige Fehlermeldung, wie sie der Dienst liefert
   * @returns Kurzfassung sowie der Originaltext, falls er mehr enthält
   */
  split(message: string): ErrorPresentation {
    const fullMessage = message.trim();
    const withoutExtras = fullMessage.replace(KLAMMERZUSATZ, '').trim();
    const firstSentence = (FIRST_SENTENCE.exec(withoutExtras)?.[0] ?? withoutExtras).trim();
    // Bestand die Meldung nur aus Klammerzusätzen, bleibt nichts übrig —
    // dann ist der Originaltext selbst die Kurzfassung.
    const headline = firstSentence === '' ? fullMessage : firstSentence;

    return { headline, details: headline === fullMessage ? null : fullMessage };
  }
}
