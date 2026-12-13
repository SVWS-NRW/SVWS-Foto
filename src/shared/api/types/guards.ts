import type { TypeGuard } from '../http/svws-http-client';

/** Beschreibung der Felder eines Objekttyps: je Feld die Prüfung seines Werts. */
type Shape<T> = { readonly [K in keyof T]-?: TypeGuard<T[K]> };

/** Lässt jeden Wert zu. */
const acceptAll = (value: unknown): value is unknown => {
  void value;
  return true;
};

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Bausteine für die handgeschriebenen Prüffunktionen der SVWS-Antworten.
 *
 * Jede Prüffunktion beschreibt Feld für Feld, was die App von einer Antwort
 * braucht — nicht mehr. Unbekannte Zusatzfelder des Servers sind erlaubt, sonst
 * bräche jede neue Serverversion die Anmeldung.
 */
export const guards = {
  string: (value: unknown): value is string => typeof value === 'string',
  number: (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value),
  boolean: (value: unknown): value is boolean => typeof value === 'boolean',

  /** Das Feld darf fehlen. */
  optional:
    <T>(guard: TypeGuard<T>): TypeGuard<T | undefined> =>
    (value): value is T | undefined =>
      value === undefined || guard(value),

  /** Das Feld darf `null` sein (z. B. `foto`, `geburtsdatum`). */
  nullable:
    <T>(guard: TypeGuard<T>): TypeGuard<T | null> =>
    (value): value is T | null =>
      value === null || guard(value),

  /** Akzeptiert jeden Wert; für Felder, die erst der Wrapper mit `listOf` ausliest. */
  unknown: acceptAll,

  /** Eine Liste (Pflicht auf oberster Ebene): jedes Nicht-Array wird abgelehnt. */
  array: (value: unknown): value is unknown[] => Array.isArray(value),

  /**
   * Liest eine Liste tolerant aus: Fehlt sie, ist `null` oder gar keine Liste,
   * ergibt das `[]`; Elemente, die `guard` nicht erfüllen (auch `null`), entfallen.
   * Wie das frühere SVWS-Paket (v1.4.1): ein einzelner kaputter Eintrag soll nicht die
   * ganze Liste (und damit die Anmeldung) kosten.
   */
  listOf:
    <T>(guard: TypeGuard<T>) =>
    (value: unknown): T[] =>
      Array.isArray(value) ? value.filter((element): element is T => guard(element)) : [],

  /** Ein Objekt, dessen Felder der Beschreibung entsprechen. */
  shape:
    <T extends object>(shape: Shape<T>): TypeGuard<T> =>
    (value): value is T =>
      isRecord(value) &&
      Object.entries(shape).every(([key, check]) => (check as TypeGuard<unknown>)(value[key])),
};
