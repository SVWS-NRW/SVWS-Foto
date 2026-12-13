import { describe, expect, it } from 'vitest';
import { isBenutzerKompetenzGruppe } from './benutzer-kompetenzgruppe.guard';

describe('isBenutzerKompetenzGruppe', () => {
  it('akzeptiert eine Gruppe, auch nur mit id', () => {
    expect(isBenutzerKompetenzGruppe({ id: 100, bezeichnung: 'Schüler-Individualdaten', spalte: 1 })).toBe(
      true
    );
    expect(isBenutzerKompetenzGruppe({ id: 100 })).toBe(true);
  });

  it('lehnt eine Gruppe ohne id ab', () => {
    expect(isBenutzerKompetenzGruppe({ bezeichnung: 'x' })).toBe(false);
  });
});
