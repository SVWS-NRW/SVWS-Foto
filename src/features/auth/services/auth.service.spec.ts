import { describe, it, expect, vi } from 'vitest';
import { AuthService } from './auth.service';
import { SvwsApiError } from '@/shared/api/http/svws-api-error';
import type { BenutzerApiService } from '@/shared/api/benutzer-api.service';
import type { SvwsConnectionService } from '@/shared/api/svws-connection.service';
import type { LoginCredentials } from '@/shared/types/login.types';

const credentials: LoginCredentials = {
  baseUrl: 'https://svws.test',
  schema: 'gymabc',
  username: 'lehrer',
  password: 'geheim',
  trustSelfSigned: false,
};

function fakeClient(): SvwsConnectionService {
  return { configure: vi.fn(), reset: vi.fn() } as unknown as SvwsConnectionService;
}

function fakeBenutzerApi(overrides: Record<string, unknown> = {}): BenutzerApiService {
  return {
    getAngemeldetenBenutzer: vi
      .fn()
      .mockResolvedValue({ id: 1, anzeigename: 'Test', istAdmin: false, kompetenzen: [22] }),
    getKompetenzKatalog: vi.fn().mockResolvedValue([
      { id: 22, idGruppe: 110, bezeichnung: 'Ändern' },
      { id: 92, idGruppe: 900, bezeichnung: 'Ändern' },
    ]),
    getKompetenzGruppen: vi.fn().mockResolvedValue([
      { id: 110, bezeichnung: 'Schüler Individualdaten' },
      { id: 900, bezeichnung: 'Lehrerdaten' },
    ]),
    ...overrides,
  } as unknown as BenutzerApiService;
}

describe('AuthService', () => {
  describe('normalizeBaseUrl', () => {
    const service = new AuthService(fakeClient(), fakeBenutzerApi());

    it.each([
      ['svws.test', 'https://svws.test'],
      ['https://svws.test/', 'https://svws.test'],
      ['http://svws.test:8443', 'http://svws.test:8443'],
      ['  https://svws.test  ', 'https://svws.test'],
    ])('normalisiert %s zu %s', (raw, expected) => {
      expect(service.normalizeBaseUrl(raw)).toBe(expected);
    });

    it('liefert null für eine leere Adresse', () => {
      expect(service.normalizeBaseUrl('   ')).toBeNull();
    });
  });

  describe('validate', () => {
    const service = new AuthService(fakeClient(), fakeBenutzerApi());

    it('akzeptiert vollständige Eingaben und liefert sie normalisiert', () => {
      const result = service.validate({ ...credentials, baseUrl: 'svws.test/', schema: ' gymabc ' });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.baseUrl).toBe('https://svws.test');
        expect(result.value.schema).toBe('gymabc');
      }
    });

    it('meldet alle leeren Pflichtfelder', () => {
      const result = service.validate({
        baseUrl: '',
        schema: '',
        username: '',
        password: '',
        trustSelfSigned: false,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toEqual(['baseUrl', 'schema', 'username']);
      }
    });

    it('erlaubt ein leeres Kennwort (SVWS-Benutzer ohne Kennwort)', () => {
      expect(service.validate({ ...credentials, password: '' }).ok).toBe(true);
    });

    it('reicht die Zertifikats-Option durch', () => {
      const result = service.validate({ ...credentials, trustSelfSigned: true });

      expect(result.ok && result.value.trustSelfSigned).toBe(true);
    });
  });

  describe('login', () => {
    it('konfiguriert den Client und liefert die Schreibberechtigung', async () => {
      const client = fakeClient();
      const service = new AuthService(client, fakeBenutzerApi());

      const result = await service.login(credentials);

      expect(client.configure).toHaveBeenCalledWith(credentials);
      // Der Benutzer führt nur die Schüler-Kompetenz (22), nicht die Lehrer-
      // Kompetenz (92) - beide Personenkreise werden getrennt beantwortet.
      expect(result.canEditFotos).toEqual({ schueler: true, lehrer: false });
      expect(result.benutzer.anzeigename).toBe('Test');
    });

    it('fragt den Kompetenzkatalog für Administratoren gar nicht erst ab', async () => {
      const api = fakeBenutzerApi({
        getAngemeldetenBenutzer: vi
          .fn()
          .mockResolvedValue({ id: 1, anzeigename: 'Admin', istAdmin: true, kompetenzen: [] }),
      });
      const service = new AuthService(fakeClient(), api);

      const result = await service.login(credentials);

      expect(result.canEditFotos).toEqual({ schueler: true, lehrer: true });
      expect(api.getKompetenzKatalog).not.toHaveBeenCalled();
    });

    it('meldet fehlende Schreibberechtigung, statt den Login abzulehnen', async () => {
      const api = fakeBenutzerApi({
        getAngemeldetenBenutzer: vi
          .fn()
          .mockResolvedValue({ id: 1, anzeigename: 'Test', istAdmin: false, kompetenzen: [] }),
      });
      const service = new AuthService(fakeClient(), api);

      await expect(service.login(credentials)).resolves.toMatchObject({
        canEditFotos: { schueler: false, lehrer: false },
      });
    });

    it('meldet allein das Lehrerrecht, wenn nur dieses vergeben ist', async () => {
      const api = fakeBenutzerApi({
        getAngemeldetenBenutzer: vi
          .fn()
          .mockResolvedValue({ id: 1, anzeigename: 'Test', istAdmin: false, kompetenzen: [92] }),
      });
      const service = new AuthService(fakeClient(), api);

      const result = await service.login(credentials);

      expect(result.canEditFotos).toEqual({ schueler: false, lehrer: true });
    });

    it('holt den Kompetenzkatalog für beide Personenkreise nur einmal', async () => {
      const api = fakeBenutzerApi();

      await new AuthService(fakeClient(), api).login(credentials);

      expect(api.getKompetenzKatalog).toHaveBeenCalledTimes(1);
      expect(api.getKompetenzGruppen).toHaveBeenCalledTimes(1);
    });

    it('verwirft die Verbindung, wenn die Zugangsdaten falsch sind', async () => {
      const client = fakeClient();
      const api = fakeBenutzerApi({
        getAngemeldetenBenutzer: vi
          .fn()
          .mockRejectedValue(new SvwsApiError('GET /benutzer', 401, 'abgelehnt')),
      });
      const service = new AuthService(client, api);

      await expect(service.login(credentials)).rejects.toMatchObject({ status: 401 });
      expect(client.reset).toHaveBeenCalled();
    });
  });

  it('logout verwirft die Verbindung', () => {
    const client = fakeClient();
    new AuthService(client, fakeBenutzerApi()).logout();

    expect(client.reset).toHaveBeenCalled();
  });
});
