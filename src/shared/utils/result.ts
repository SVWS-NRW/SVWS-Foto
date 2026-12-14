/**
 * Schlanker `Result`-Typ für Operationen, deren Fehlschlag ein *erwarteter*
 * Normalfall ist (z. B. das Parsen einer fremden `Bildimport.txt`).
 *
 * Für unerwartete Fehler (Netzwerk, Programmierfehler) werden weiterhin
 * Exceptions verwendet — für SVWS-Zugriffe {@link SvwsApiError} mit dem HTTP-`status`
 * (`null`, wenn keine Antwort kam).
 */
export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

/** Erzeugt ein erfolgreiches {@link Result}. */
export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

/** Erzeugt ein fehlgeschlagenes {@link Result}. */
export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}
