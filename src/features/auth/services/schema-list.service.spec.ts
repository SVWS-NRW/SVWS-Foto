import { describe, it, expect, vi } from 'vitest';
import { SchemaListService } from './schema-list.service';

function respond(body: unknown, ok = true): typeof fetch {
  return vi.fn(async () => ({ ok, json: async () => body }) as Response);
}

describe('SchemaListService.fetchNames', () => {
  it('filtert deaktivierte, leere und doppelte Einträge und toleriert Strings und "schema"', async () => {
    const fetchFn = respond([
      { name: 'gym', isDefault: false, isDeactivated: false },
      { name: 'alt', isDeactivated: true },
      { name: '  ' },
      'real',
      { schema: 'berufskolleg' },
      { name: 'gym' },
    ]);

    expect(await new SchemaListService(fetchFn).fetchNames('https://svws.test/')).toEqual([
      'gym',
      'real',
      'berufskolleg',
    ]);
    expect(fetchFn).toHaveBeenCalledWith(
      'https://svws.test/config/db/schemata',
      expect.objectContaining({ headers: { Accept: 'application/json' } })
    );
  });

  it('ergänzt https:// ohne Protokoll', async () => {
    const fetchFn = respond([]);

    await new SchemaListService(fetchFn).fetchNames('svws.test');

    expect(vi.mocked(fetchFn).mock.calls[0]?.[0]).toBe('https://svws.test/config/db/schemata');
  });

  it.each(['', '  ', 'https://'])('fragt bei der Adresse "%s" nicht nach', async (adresse) => {
    const fetchFn = respond([]);

    expect(await new SchemaListService(fetchFn).fetchNames(adresse)).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('gibt bei Statusfehler, Netzfehler und Nicht-Liste eine leere Liste zurück', async () => {
    const fails = vi.fn(async () => {
      throw new TypeError('offline');
    }) as unknown as typeof fetch;

    expect(await new SchemaListService(respond([], false)).fetchNames('https://a.test')).toEqual([]);
    expect(await new SchemaListService(fails).fetchNames('https://a.test')).toEqual([]);
    expect(await new SchemaListService(respond({ a: 1 })).fetchNames('https://a.test')).toEqual([]);
  });
});
