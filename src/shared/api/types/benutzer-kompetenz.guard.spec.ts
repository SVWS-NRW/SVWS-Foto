import { describe, expect, it } from 'vitest';
import { isBenutzerKompetenz } from './benutzer-kompetenz.guard';

describe('isBenutzerKompetenz', () => {
  it('akzeptiert einen Katalogeintrag, auch nur mit id', () => {
    expect(isBenutzerKompetenz({ id: 11, gruppe_id: 100, bezeichnung: 'Ansehen', tooltip: 'x' })).toBe(true);
    expect(isBenutzerKompetenz({ id: 11 })).toBe(true);
  });

  it('lehnt einen Eintrag ohne id ab', () => {
    expect(isBenutzerKompetenz({ gruppe_id: 100, bezeichnung: 'Ansehen' })).toBe(false);
  });
});
