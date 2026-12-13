import { describe, expect, it } from 'vitest';
import { isJahrgangsDaten } from './jahrgangs-daten.guard';

describe('isJahrgangsDaten', () => {
  it('akzeptiert einen Jahrgang, auch mit kuerzel und bezeichnung null', () => {
    expect(isJahrgangsDaten({ id: 2, kuerzel: null, bezeichnung: null, istSichtbar: true })).toBe(true);
  });

  it('lehnt einen Jahrgang ohne id ab', () => {
    expect(isJahrgangsDaten({ kuerzel: '10' })).toBe(false);
  });
});
