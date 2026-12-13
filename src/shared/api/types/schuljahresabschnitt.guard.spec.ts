import { describe, expect, it } from 'vitest';
import { isSchuljahresabschnitt } from './schuljahresabschnitt.guard';

describe('isSchuljahresabschnitt', () => {
  it('akzeptiert einen Abschnitt, auch nur mit id', () => {
    expect(isSchuljahresabschnitt({ id: 42, schuljahr: 2026, abschnitt: 1, idVorigerAbschnitt: null })).toBe(
      true
    );
    expect(isSchuljahresabschnitt({ id: 42 })).toBe(true);
  });

  it('lehnt einen Abschnitt ohne id ab', () => {
    expect(isSchuljahresabschnitt({ schuljahr: 2026 })).toBe(false);
  });
});
