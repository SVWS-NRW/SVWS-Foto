import { describe, expect, it } from 'vitest';
import { buildUrl } from './build-url';

const PATH = '/schueler/{id}/stammdaten';

describe('buildUrl', () => {
  it('hängt /db/{schema} an und füllt Platzhalter (mit abschließendem Slash)', () => {
    expect(buildUrl('https://svws.example:8443/', 'schule', PATH, { id: 7 })).toBe(
      'https://svws.example:8443/db/schule/schueler/7/stammdaten'
    );
  });

  it('liefert dasselbe Ergebnis ohne abschließenden Slash', () => {
    expect(buildUrl('https://svws.example:8443', 'schule', PATH, { id: 7 })).toBe(
      'https://svws.example:8443/db/schule/schueler/7/stammdaten'
    );
  });

  it('entfernt mehrere abschließende Slashes und behält http:// und Pfadpräfix', () => {
    expect(buildUrl('http://host/svws//', 'schule', PATH, { id: 1 })).toBe(
      'http://host/svws/db/schule/schueler/1/stammdaten'
    );
  });

  it('kodiert Schema und Parameter', () => {
    expect(buildUrl('https://h', 'a b/c', '/x/{id}', { id: 'ä/?#' })).toBe(
      'https://h/db/a%20b%2Fc/x/%C3%A4%2F%3F%23'
    );
  });

  it('wirft bei fehlendem Platzhalter', () => {
    expect(() => buildUrl('https://h', 's', PATH, {})).toThrow(/\{id\}/);
  });
});
