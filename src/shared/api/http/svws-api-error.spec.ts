import { describe, expect, it } from 'vitest';
import { SvwsApiError } from './svws-api-error';

describe('SvwsApiError', () => {
  it('trägt Operation, Status und Detail und stellt die Operation der Meldung voran', () => {
    const error = new SvwsApiError('GET /x', 404, 'weg', 'Detail');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('SvwsApiError');
    expect(error.message).toBe('GET /x: weg');
    expect([error.operation, error.status, error.detail]).toEqual(['GET /x', 404, 'Detail']);
  });
});
