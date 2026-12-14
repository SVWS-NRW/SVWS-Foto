import { describe, expect, it } from 'vitest';
import { isLehrerEinwilligung } from './lehrer-einwilligung.guard';

describe('isLehrerEinwilligung', () => {
  it('akzeptiert eine Einwilligung mit den Lehrer-Feldnamen', () => {
    expect(
      isLehrerEinwilligung({ idLehrer: 5, idEinwilligungsart: 3, istZugestimmt: true, istAbgefragt: true })
    ).toBe(true);
  });

  it('lehnt eine Einwilligung ohne Einwilligungsart ab', () => {
    expect(isLehrerEinwilligung({ idLehrer: 5, istZugestimmt: true })).toBe(false);
  });
});
