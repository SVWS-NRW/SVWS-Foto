import { describe, expect, it } from 'vitest';
import { describeOperation } from './describe-operation';
import { SVWS_OPERATIONS } from './svws-operations';

describe('SVWS_OPERATIONS', () => {
  it('enthält jede Operation einmal, mit Pfad ohne Schema-Präfix', () => {
    const beschreibungen = Object.values(SVWS_OPERATIONS).map(describeOperation);

    expect(new Set(beschreibungen).size).toBe(beschreibungen.length);
    expect(
      Object.values(SVWS_OPERATIONS).every((op) => op.path.startsWith('/') && !op.path.startsWith('/db'))
    ).toBe(true);
  });

  it('kennt für Lehrkräfte keinen Sammel-PATCH', () => {
    expect(SVWS_OPERATIONS.lehrerStammdatenMehrere.method).toBe('POST');
  });
});
