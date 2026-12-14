import { afterEach, describe, it, expect, vi } from 'vitest';
import { SvwsConnectionService } from './svws-connection.service';
import { SvwsHttpClient } from './http/svws-http-client';
import { SVWS_OPERATIONS } from './http/svws-operations';

const verbindung = {
  baseUrl: 'https://svws.example.org/',
  schema: 'Testdaten_GE',
  username: 'admin',
  password: 'geheim',
  trustSelfSigned: true,
};

describe('SvwsConnectionService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('wirft, solange keine Verbindung konfiguriert ist', () => {
    const service = new SvwsConnectionService();

    expect(() => service.requireClient()).toThrow(/keine SVWS-Verbindung/);
  });

  it('liefert nach configure einen Client', () => {
    const service = new SvwsConnectionService();
    service.configure(verbindung);

    expect(service.requireClient()).toBeInstanceOf(SvwsHttpClient);
  });

  it('adressiert Server und Schema der Verbindung und meldet mit deren Zugangsdaten an', async () => {
    const fetchFn = vi.fn<typeof fetch>(() => Promise.resolve(Response.json([])));
    vi.stubGlobal('fetch', fetchFn);
    const service = new SvwsConnectionService();
    service.configure(verbindung);

    await service
      .requireClient()
      .request(SVWS_OPERATIONS.lehrerListe, {}, (v): v is unknown[] => Array.isArray(v));

    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://svws.example.org/db/Testdaten_GE/lehrer');
    expect(init.headers).toMatchObject({ Authorization: `Basic ${btoa('admin:geheim')}` });
  });

  it('baut bei erneutem configure einen neuen Client', () => {
    const service = new SvwsConnectionService();
    service.configure(verbindung);
    const erster = service.requireClient();
    service.configure({ ...verbindung, schema: 'Testdaten_GY' });

    expect(service.requireClient()).not.toBe(erster);
  });

  it('verwirft die Verbindung bei reset', () => {
    const service = new SvwsConnectionService();
    service.configure(verbindung);
    service.reset();

    expect(() => service.requireClient()).toThrow();
  });
});
