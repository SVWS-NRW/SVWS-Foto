import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useAuth } from './useAuth';
import { AuthService } from '../services/auth.service';
import { SvwsApiError } from '@/shared/api/http/svws-api-error';
import { useSchoolYearStore } from '@/stores/school-year.store';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import type { LoginCredentials } from '@/shared/types/login.types';
import type { SecretStorage, SettingsStorage } from '@/shared/platform/platform.types';

const env = vi.hoisted(() => ({
  bridge: null as { setTrustSelfSigned: (origin: string, trusted: boolean) => Promise<void> } | null,
  settings: null as unknown,
  secrets: null as unknown,
}));
vi.mock('@/shared/platform/platform', () => ({
  getElectronBridge: () => env.bridge,
  getSettingsStorage: () => env.settings,
  getSecretStorage: () => env.secrets,
}));

function memorySettings(
  initial: Record<string, unknown> = {}
): SettingsStorage & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>(Object.entries(initial));
  return {
    data,
    load: (key) => data.get(key),
    save: (key, value) => void data.set(key, JSON.parse(JSON.stringify(value))),
    remove: (key) => void data.delete(key),
  };
}

function memorySecrets(available: boolean): SecretStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    isAvailable: async () => available,
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
    remove: async (key) => void data.delete(key),
  };
}

const credentials: LoginCredentials = {
  baseUrl: 'https://svws.test',
  schema: 'gymabc',
  username: 'lehrer',
  password: 'geheim',
  trustSelfSigned: false,
};

const allRights = { schueler: true, lehrer: true };

function authService(
  login = vi.fn().mockResolvedValue({ benutzer: { id: 1 }, canEditFotos: allRights })
): AuthService {
  const service = new AuthService();
  vi.spyOn(service, 'validate').mockReturnValue({ ok: true, value: credentials });
  vi.spyOn(service, 'login').mockImplementation(login);
  return service;
}

describe('useAuth', () => {
  beforeEach(() => {
    env.bridge = null;
    env.settings = memorySettings();
    env.secrets = memorySecrets(true);
    setActivePinia(createPinia());
    vi.spyOn(useSchoolYearStore(), 'load').mockResolvedValue(undefined);
  });

  it('meldet erfolgreich an und schaltet isLoading korrekt', async () => {
    const auth = useAuth(authService());

    const promise = auth.login(credentials);
    expect(auth.isLoading.value).toBe(true);

    await expect(promise).resolves.toBe(true);
    expect(auth.isLoading.value).toBe(false);
    expect(auth.isAuthenticated.value).toBe(true);
  });

  it('meldet Validierungsfehler ohne den Server zu kontaktieren', async () => {
    const service = new AuthService();
    vi.spyOn(service, 'validate').mockReturnValue({ ok: false, error: ['baseUrl'] });
    const login = vi.spyOn(service, 'login');
    const auth = useAuth(service);

    await expect(auth.login(credentials)).resolves.toBe(false);
    expect(auth.invalidFields.value).toEqual(['baseUrl']);
    expect(login).not.toHaveBeenCalled();
  });

  it('verweigert die Anmeldung, wenn in KEINEM Personenkreis geschrieben werden darf', async () => {
    // Ohne Schreibrecht ist SVWS Foto zwecklos - das muss beim Login
    // auffallen und nicht erst beim Speichern.
    const loadSchoolYears = vi.spyOn(useSchoolYearStore(), 'load');
    const withoutRights = { schueler: false, lehrer: false };
    const auth = useAuth(
      authService(vi.fn().mockResolvedValue({ benutzer: { id: 1 }, canEditFotos: withoutRights }))
    );

    await expect(auth.login(credentials)).resolves.toBe(false);
    expect(auth.errorMessage.value).toContain('SCHUELER_INDIVIDUALDATEN_AENDERN');
    expect(auth.errorMessage.value).toContain('LEHRERDATEN_AENDERN');
    expect(auth.isAuthenticated.value).toBe(false);
    expect(loadSchoolYears).not.toHaveBeenCalled();
  });

  it('lässt herein, wer allein Lehrerfotos ändern darf', async () => {
    // Der Bestand des Kollegiums kommt vom Server; hier zählt nur, dass die
    // Anmeldung ihn statt der Schülerliste lädt.
    vi.spyOn(useTeacherListStore(), 'load').mockResolvedValue(undefined);
    // Ein Benutzer mit nur einem der beiden Rechte arbeitet in seinem Modus
    // vollwertig - ihn auszusperren wäre falsch.
    const teacherOnly = { schueler: false, lehrer: true };
    const auth = useAuth(
      authService(vi.fn().mockResolvedValue({ benutzer: { id: 1 }, canEditFotos: teacherOnly }))
    );

    await expect(auth.login(credentials)).resolves.toBe(true);
    expect(auth.isAuthenticated.value).toBe(true);
    expect(usePersonModeStore().modus).toBe('lehrer');
  });

  it('übersetzt einen Login-Fehler in eine Meldung', async () => {
    const auth = useAuth(
      authService(vi.fn().mockRejectedValue(new SvwsApiError('GET /benutzer', 401, 'abgelehnt')))
    );

    await expect(auth.login(credentials)).resolves.toBe(false);
    expect(auth.errorMessage.value).toContain('Benutzername oder Kennwort ist falsch');
    expect(auth.isLoading.value).toBe(false);
  });

  describe('Zertifikatsvertrauen (Electron-Brücke)', () => {
    it('ruft setTrustSelfSigned mit Herkunft und Wert vor der Anmeldung auf', async () => {
      const reihenfolge: string[] = [];
      const setTrustSelfSigned = vi.fn(async () => void reihenfolge.push('trust'));
      env.bridge = { setTrustSelfSigned };
      const login = vi.fn(async () => {
        reihenfolge.push('login');
        return { benutzer: { id: 1 }, canEditFotos: allRights };
      });
      const service = authService(login);
      vi.spyOn(service, 'validate').mockReturnValue({
        ok: true,
        value: { ...credentials, baseUrl: 'https://svws.test:8443/pfad', trustSelfSigned: true },
      });

      await useAuth(service).login(credentials);

      expect(setTrustSelfSigned).toHaveBeenCalledWith('https://svws.test:8443', true);
      expect(reihenfolge).toEqual(['trust', 'login']);
    });

    it('ruft ohne Brücke nichts auf und läuft fehlerfrei', async () => {
      const auth = useAuth(authService());

      await expect(auth.login(credentials)).resolves.toBe(true);
      expect(auth.errorMessage.value).toBeNull();
    });

    it('meldet eine unbrauchbare Serveradresse als Validierungsfehler', async () => {
      const setTrustSelfSigned = vi.fn();
      env.bridge = { setTrustSelfSigned };
      const auth = useAuth(new AuthService());

      await expect(auth.login({ ...credentials, baseUrl: 'https://[kaputt' })).resolves.toBe(false);

      expect(auth.invalidFields.value).toContain('baseUrl');
      expect(auth.errorMessage.value).toBe('Bitte füllen Sie die markierten Felder aus.');
      expect(setTrustSelfSigned).not.toHaveBeenCalled();
    });
  });

  describe('Kennwort merken', () => {
    const gemerkt = { baseUrl: 'https://svws.test', schema: 's', username: 'u', rememberPassword: true };

    it('legt das Kennwort im Tresor ab, wenn gewählt und der Tresor verfügbar ist', async () => {
      const secrets = memorySecrets(true);
      env.settings = memorySettings({ 'svws-foto.connection': gemerkt });
      env.secrets = secrets;

      await useAuth(authService()).login(credentials);

      expect(JSON.parse(secrets.data.get('svws-foto.password') ?? '')).toEqual({
        baseUrl: 'https://svws.test',
        schema: 'gymabc',
        username: 'lehrer',
        password: 'geheim',
      });
      expect(JSON.stringify([...(env.settings as { data: Map<string, unknown> }).data])).not.toContain(
        'geheim'
      );
    });

    it('entfernt das Kennwort, wenn die Option abgewählt ist', async () => {
      const secrets = memorySecrets(true);
      await secrets.set('svws-foto.password', 'alt');
      env.settings = memorySettings({ 'svws-foto.connection': { ...gemerkt, rememberPassword: false } });
      env.secrets = secrets;

      await useAuth(authService()).login(credentials);

      expect(secrets.data.size).toBe(0);
    });

    it('speichert im Browser (kein Tresor) nie ein Kennwort', async () => {
      const secrets = memorySecrets(false);
      const settings = memorySettings({ 'svws-foto.connection': gemerkt });
      env.settings = settings;
      env.secrets = secrets;

      await useAuth(authService()).login(credentials);

      expect(secrets.data.size).toBe(0);
      expect(JSON.stringify([...settings.data])).not.toContain('geheim');
    });
  });
});
