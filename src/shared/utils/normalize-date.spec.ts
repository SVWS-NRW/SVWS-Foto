import { describe, it, expect } from 'vitest';
import { normalizeDate } from './normalize-date';

describe('normalizeDate', () => {
  it.each([
    ['12.03.1995', '1995-03-12'],
    ['1.3.1995', '1995-03-01'],
    ['24/06/1995', '1995-06-24'],
    ['1995-03-12', '1995-03-12'],
    ['  12.03.1995  ', '1995-03-12'],
  ])('normalisiert %s zu %s', (raw, expected) => {
    expect(normalizeDate(raw)).toBe(expected);
  });

  it.each([[''], ['   '], ['31.02.1995'], ['1995-02-31'], ['12.13.1995'], ['12.03.95'], ['keinDatum']])(
    'lehnt %s ab',
    (raw) => {
      expect(normalizeDate(raw)).toBeNull();
    }
  );
});
