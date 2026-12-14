import { describe, expect, it } from 'vitest';
import { isKlassenDaten } from './klassen-daten.guard';

describe('isKlassenDaten', () => {
  it('akzeptiert eine Klasse, auch mit kuerzel: null', () => {
    expect(isKlassenDaten({ id: 1, kuerzel: null, beschreibung: '10a' })).toBe(true);
  });

  it('lehnt eine Klasse ohne id ab', () => {
    expect(isKlassenDaten({ kuerzel: '10a' })).toBe(false);
  });
});
