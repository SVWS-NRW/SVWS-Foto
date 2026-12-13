import { describe, expect, it } from 'vitest';
import { guards } from './guards';

describe('guards', () => {
  it('erkennt Grundtypen und lehnt NaN ab', () => {
    expect(guards.string('a')).toBe(true);
    expect(guards.string(1)).toBe(false);
    expect(guards.number(1)).toBe(true);
    expect(guards.number(Number.NaN)).toBe(false);
    expect(guards.boolean(false)).toBe(true);
    expect(guards.boolean('false')).toBe(false);
  });

  it('optional lässt undefined zu, nullable lässt null zu — jeweils nur das', () => {
    expect(guards.optional(guards.string)(undefined)).toBe(true);
    expect(guards.optional(guards.string)(null)).toBe(false);
    expect(guards.nullable(guards.string)(null)).toBe(true);
    expect(guards.nullable(guards.string)(undefined)).toBe(false);
  });

  it('array verlangt eine Liste, unknown nimmt alles', () => {
    expect(guards.array([])).toBe(true);
    expect(guards.array({ length: 0 })).toBe(false);
    expect(guards.array(null)).toBe(false);
    expect(guards.unknown(undefined)).toBe(true);
  });

  describe('listOf', () => {
    const numbers = guards.listOf(guards.number);

    it('behält passende Elemente und verwirft null und Fremdes', () => {
      expect(numbers([1, null, 'x', 2, undefined])).toEqual([1, 2]);
    });

    it.each([undefined, null, 'x', { length: 1 }])('macht %j zu einer leeren Liste', (wert) => {
      expect(numbers(wert)).toEqual([]);
    });

    it('lässt eine vollständige Liste unverändert', () => {
      expect(numbers([1, 2])).toEqual([1, 2]);
    });
  });

  it('shape verlangt die Felder, erlaubt Zusatzfelder und lehnt Nicht-Objekte ab', () => {
    const check = guards.shape<{ id: number; name?: string }>({
      id: guards.number,
      name: guards.optional(guards.string),
    });
    expect(check({ id: 1, extra: true })).toBe(true);
    expect(check({ id: 1, name: 'Bea' })).toBe(true);
    expect(check({ name: 'Bea' })).toBe(false);
    expect(check({ id: 1, name: 5 })).toBe(false);
    expect(check(null)).toBe(false);
    expect(check([])).toBe(false);
    expect(check('x')).toBe(false);
  });
});
