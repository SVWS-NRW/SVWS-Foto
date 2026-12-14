import { describe, expect, it } from 'vitest';
import { isEinwilligungsart } from './einwilligungsart.guard';

describe('isEinwilligungsart', () => {
  it('akzeptiert eine Art, auch mit schluessel: null oder nur mit id', () => {
    expect(
      isEinwilligungsart({ id: 1, bezeichnung: 'Verwendung Foto', schluessel: 'FOTO', idPersonTyp: 2 })
    ).toBe(true);
    expect(isEinwilligungsart({ id: 1, bezeichnung: 'Verwendung Foto', schluessel: null })).toBe(true);
    expect(isEinwilligungsart({ id: 1 })).toBe(true);
  });

  it('lehnt eine Art ohne id ab', () => {
    expect(isEinwilligungsart({ bezeichnung: 'Verwendung Foto' })).toBe(false);
  });
});
