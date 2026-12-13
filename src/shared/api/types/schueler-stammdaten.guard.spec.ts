import { describe, expect, it } from 'vitest';
import { isSchuelerStammdaten } from './schueler-stammdaten.guard';

describe('isSchuelerStammdaten', () => {
  it.each([{ id: 7, foto: 'QUJD' }, { id: 7, foto: null }, { id: 7 }])('akzeptiert %j', (wert) => {
    expect(isSchuelerStammdaten({ ...wert, nachname: 'Beurlaubt' })).toBe(true);
  });

  it('lehnt ein fehlendes Pflichtfeld id ab', () => {
    expect(isSchuelerStammdaten({ foto: 'QUJD' })).toBe(false);
  });

  it('lehnt ein Foto ab, das kein Text ist', () => {
    expect(isSchuelerStammdaten({ id: 7, foto: 5 })).toBe(false);
  });
});
