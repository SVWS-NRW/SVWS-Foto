import { describe, expect, it } from 'vitest';
import { isSchuleStammdaten } from './schule-stammdaten.guard';

describe('isSchuleStammdaten', () => {
  it('akzeptiert Stammdaten, auch ohne Schulnummer und Abschnitte', () => {
    expect(
      isSchuleStammdaten({ bezeichnung1: 'Gymnasium Musterstadt', schulNr: 123456, abschnitte: [] })
    ).toBe(true);
    expect(isSchuleStammdaten({})).toBe(true);
  });

  it('lehnt falsch getypte Felder und Nicht-Objekte ab', () => {
    expect(isSchuleStammdaten({ bezeichnung1: 5 })).toBe(false);
    expect(isSchuleStammdaten({ schulNr: '168832' })).toBe(false);
    expect(isSchuleStammdaten([])).toBe(false);
  });
});
