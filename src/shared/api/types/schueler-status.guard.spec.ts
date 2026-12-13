import { describe, expect, it } from 'vitest';
import { isSchuelerStatus } from './schueler-status.guard';

describe('isSchuelerStatus', () => {
  it('akzeptiert einen Katalogeintrag, auch nur mit id', () => {
    expect(isSchuelerStatus({ id: 2, kuerzel: 'A', text: 'Aktiv', schluessel: '2' })).toBe(true);
    expect(isSchuelerStatus({ id: 2 })).toBe(true);
  });

  it('lehnt einen Eintrag ohne id ab', () => {
    expect(isSchuelerStatus({ kuerzel: 'A', text: 'Aktiv' })).toBe(false);
  });
});
