import { describe, it, expect } from 'vitest';
import { ImageError } from './image-error.service';

describe('ImageError', () => {
  it('trägt eine benutzerlesbare Meldung je Kategorie', () => {
    expect(new ImageError('decode').message).toContain('Bild');
    expect(new ImageError('canvas').message).toContain('Canvas');
    expect(new ImageError('modelLoad').message).toContain('Gesichtserkennung');
  });

  it('hängt einen Detailtext in Klammern an', () => {
    expect(new ImageError('parameter', { detail: 'Seitenverhältnis' }).message).toContain(
      '(Seitenverhältnis)'
    );
  });

  it('bewahrt die technische Ursache für das Debugging', () => {
    const cause = new Error('WASM fehlt');

    expect(new ImageError('modelLoad', { cause }).cause).toBe(cause);
  });
});

describe('ImageError.from', () => {
  it('reicht einen bereits klassifizierten Fehler unverändert durch', () => {
    const original = new ImageError('decode');

    expect(ImageError.from(original, 'detection')).toBe(original);
  });

  it('klassifiziert einen unbekannten Fehler mit der Ersatzkategorie', () => {
    const result = ImageError.from(new TypeError('kaputt'), 'detection');

    expect(result).toBeInstanceOf(ImageError);
    expect(result.kind).toBe('detection');
  });

  it('kommt auch mit einem geworfenen Nicht-Fehler zurecht', () => {
    expect(ImageError.from('irgendwas', 'encode').kind).toBe('encode');
  });
});
