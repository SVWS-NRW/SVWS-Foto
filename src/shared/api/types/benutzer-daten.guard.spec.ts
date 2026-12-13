import { describe, expect, it } from 'vitest';
import { isBenutzerDaten } from './benutzer-daten.guard';

describe('isBenutzerDaten', () => {
  it('akzeptiert einen Benutzer, auch mit null in den Kompetenzen (die filtert der Wrapper)', () => {
    expect(
      isBenutzerDaten({
        id: 1,
        anzeigename: 'Verwaltung Vera',
        istAdmin: false,
        kompetenzen: [100, null],
        name: 'admin',
      })
    ).toBe(true);
  });

  it('lehnt falsch getypte Felder und Nicht-Objekte ab', () => {
    expect(isBenutzerDaten({ anzeigename: 5 })).toBe(false);
    expect(isBenutzerDaten({ istAdmin: 'ja' })).toBe(false);
    expect(isBenutzerDaten('<html>')).toBe(false);
  });
});
