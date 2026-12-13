import { describe, expect, it } from 'vitest';
import { isKursDaten } from './kurs-daten.guard';

describe('isKursDaten', () => {
  it('akzeptiert einen Kurs', () => {
    expect(isKursDaten({ id: 3, kuerzel: 'M-GK1', istSichtbar: true })).toBe(true);
  });

  it('lehnt einen Kurs ohne id ab', () => {
    expect(isKursDaten({ kuerzel: 'M-GK1' })).toBe(false);
  });
});
