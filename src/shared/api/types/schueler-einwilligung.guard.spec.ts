import { describe, expect, it } from 'vitest';
import { isSchuelerEinwilligung } from './schueler-einwilligung.guard';

describe('isSchuelerEinwilligung', () => {
  it('akzeptiert eine Einwilligung', () => {
    expect(
      isSchuelerEinwilligung({ idSchueler: 7, idEinwilligungsart: 3, status: true, abgefragt: false })
    ).toBe(true);
  });

  it('lehnt eine Einwilligung ohne Einwilligungsart ab', () => {
    expect(isSchuelerEinwilligung({ idSchueler: 7, status: true })).toBe(false);
  });
});
