import { describe, expect, it } from 'vitest';
import { describeOperation } from './describe-operation';

describe('describeOperation', () => {
  it('formatiert „METHODE Pfad“', () => {
    expect(describeOperation({ method: 'PATCH', path: '/schueler/{id}/stammdaten' })).toBe(
      'PATCH /schueler/{id}/stammdaten'
    );
  });
});
