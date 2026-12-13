import { describe, expect, it } from 'vitest';
import { isSchuelerListe } from './schueler-liste.guard';

describe('isSchuelerListe', () => {
  it('akzeptiert ein Objekt, auch mit Zusatzfeldern und fehlenden Listen (die liest der Wrapper tolerant)', () => {
    expect(
      isSchuelerListe({ idSchuljahresabschnitt: 4, schueler: [], klassen: [], kurse: [], jahrgaenge: [] })
    ).toBe(true);
    expect(isSchuelerListe({})).toBe(true);
  });

  it('lehnt eine Antwort ab, die kein Objekt ist (z. B. HTML-Seite oder Liste)', () => {
    expect(isSchuelerListe([])).toBe(false);
    expect(isSchuelerListe('<html>')).toBe(false);
    expect(isSchuelerListe(null)).toBe(false);
  });
});
