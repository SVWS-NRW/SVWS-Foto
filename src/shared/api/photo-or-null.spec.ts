import { describe, expect, it } from 'vitest';
import { photoOrNull } from './photo-or-null';

describe('photoOrNull', () => {
  it('reicht ein vorhandenes Foto durch', () => {
    expect(photoOrNull('QUJD')).toBe('QUJD');
  });

  it.each([null, undefined, ''])('macht %j zu null', (wert) => {
    expect(photoOrNull(wert)).toBeNull();
  });
});
