/**
 * Normalisiert ein Geburtsdatum aus einer Fremddatei auf das ISO-Format
 * `YYYY-MM-DD`, in dem der SVWS-Server Geburtsdaten liefert.
 *
 * Unterstützt die in `Bildimport.txt` und `meta.xml` üblichen Schreibweisen
 * `TT.MM.JJJJ`, `TT/MM/JJJJ` sowie bereits normalisiertes `YYYY-MM-DD`.
 *
 * @param raw - Datum in unbekanntem Format
 * @returns ISO-Datum oder `null`, wenn es sich nicht deuten lässt
 */
export function normalizeDate(raw: string): string | null {
  const value = raw.trim();
  if (value === '') {
    return null;
  }

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) {
    return isValidDate(iso[1], iso[2], iso[3]) ? value : null;
  }

  const german = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(value);
  if (german === null) {
    return null;
  }
  const [, tag, monat, jahr] = german;
  const paddedTag = (tag ?? '').padStart(2, '0');
  const paddedMonat = (monat ?? '').padStart(2, '0');
  return isValidDate(jahr, paddedMonat, paddedTag) ? `${jahr}-${paddedMonat}-${paddedTag}` : null;
}

/** Prüft, ob die Bestandteile ein real existierendes Datum bilden (z. B. kein 31.02.). */
function isValidDate(jahr?: string, monat?: string, tag?: string): boolean {
  if (jahr === undefined || monat === undefined || tag === undefined) {
    return false;
  }
  const date = new Date(`${jahr}-${monat}-${tag}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCDate() === Number(tag) &&
    date.getUTCMonth() + 1 === Number(monat)
  );
}
