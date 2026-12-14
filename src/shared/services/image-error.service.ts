/**
 * Fachliche Kategorie eines Fehlers der Bildverarbeitung — bewusst getrennt von
 * {@link SvwsApiError}, denn ein defektes JPEG ist kein HTTP-Problem.
 *
 * Nicht enthalten ist „kein Gesicht erkannt“: das ist ein gültiges Ergebnis der
 * Erkennung, kein Fehler, und wird als Rückgabewert transportiert.
 */
export type ImageErrorKind =
  /** Datei konnte nicht gelesen/dekodiert werden (defekt, unbekanntes Format). */
  | 'decode'
  /** Kein 2D-Canvas-Kontext verfügbar. */
  | 'canvas'
  /** Rendern/JPEG-Kodieren lieferte kein Bild. */
  | 'encode'
  /** Ungültige Bildparameter (Maße, Zuschnitt, Drehung, Zielgröße). */
  | 'parameter'
  /** MediaPipe-Runtime (WASM) oder Modell nicht ladbar. */
  | 'modelLoad'
  /** Die Erkennung selbst ist gescheitert (Modell lief, warf aber). */
  | 'detection';

const MESSAGES: Readonly<Record<ImageErrorKind, string>> = {
  decode: 'Das Bild konnte nicht gelesen werden. Möglicherweise ist die Datei beschädigt.',
  canvas: 'Der Browser stellt keinen 2D-Canvas-Kontext bereit.',
  encode: 'Das bearbeitete Bild konnte nicht erzeugt werden.',
  parameter: 'Die Bildparameter sind ungültig.',
  modelLoad: 'Die Gesichtserkennung konnte nicht geladen werden.',
  detection: 'Die Gesichtserkennung ist fehlgeschlagen.',
};

/**
 * Einheitlicher Fehlertyp der Bildpipeline (Dekodieren, Rendern, Skalieren,
 * Gesichtserkennung).
 *
 * Die Meldung ist benutzerlesbar; die technische Ursache bleibt über
 * `cause` für die Konsole erhalten, damit ein WASM-/Modellfehler beim Debuggen
 * nicht verlorengeht.
 */
export class ImageError extends Error {
  constructor(
    readonly kind: ImageErrorKind,
    options?: { readonly cause?: unknown; readonly detail?: string }
  ) {
    const base = MESSAGES[kind];
    super(options?.detail === undefined ? base : `${base} (${options.detail})`, { cause: options?.cause });
    this.name = 'ImageError';
  }

  /**
   * Normalisiert einen beliebigen `catch`-Wert.
   *
   * Ein bereits klassifizierter {@link ImageError} wird unverändert
   * durchgereicht, damit die genauere Kategorie einer tieferen Schicht (z. B.
   * `decode`) nicht von der gröberen des Aufrufers (`detection`) überschrieben
   * wird.
   *
   * @param cause - unbekannter Fehlerwert aus einem `catch`-Block
   * @param fallback - Kategorie, falls der Wert noch nicht klassifiziert ist
   */
  static from(cause: unknown, fallback: ImageErrorKind): ImageError {
    return cause instanceof ImageError ? cause : new ImageError(fallback, { cause });
  }
}
