import { describe, it, expect } from 'vitest';
import { useConnectionSettings } from './useConnectionSettings';
import { CredentialStorageService } from '../services/credential-storage.service';
import { defaultConnection } from '../services/default-connection';
import type { StoredConnection } from '../types/connection.types';
import type { SecretStorage, SettingsStorage } from '@/shared/platform/platform.types';

const gespeichert: StoredConnection = {
  baseUrl: 'https://svws.test',
  schema: 'gymabc',
  username: 'lehrer',
  password: 'geheim',
  rememberPassword: true,
  targetSize: 400,
  trustSelfSigned: true,
  einwilligungsart: 'auto',
};

function stores(secretsAvailable = true) {
  const settingsData = new Map<string, unknown>();
  const secretData = new Map<string, string>();
  const settings: SettingsStorage = {
    load: (key) => settingsData.get(key),
    save: (key, value) => void settingsData.set(key, JSON.parse(JSON.stringify(value))),
    remove: (key) => void settingsData.delete(key),
  };
  const secrets: SecretStorage = {
    isAvailable: async () => secretsAvailable,
    get: async (key) => secretData.get(key) ?? null,
    set: async (key, value) => void secretData.set(key, value),
    remove: async (key) => void secretData.delete(key),
  };
  return { settingsData, secretData, service: new CredentialStorageService(settings, secrets) };
}

describe('useConnectionSettings', () => {
  it('lädt die gespeicherten Werte', async () => {
    const { service } = stores();
    await service.save(gespeichert);
    const { settings, isReady, load } = useConnectionSettings(service);

    await load();

    expect(settings.value).toEqual(gespeichert);
    expect(isReady.value).toBe(true);
  });

  it('fällt ohne gespeicherte Werte auf die Vorgaben zurück', async () => {
    const { settings, load } = useConnectionSettings(stores().service);

    await load();

    expect(settings.value).toEqual(defaultConnection());
  });

  it('schreibt und übernimmt die neuen Werte', async () => {
    const { service } = stores();
    const { settings, save } = useConnectionSettings(service);

    await save({ ...gespeichert, targetSize: 320 });

    expect(settings.value.targetSize).toBe(320);
    expect(await service.load()).toMatchObject({ targetSize: 320 });
  });

  it('verwirft mit clear alles und kehrt zu den Vorgaben zurück', async () => {
    const { service, settingsData, secretData } = stores();
    const { settings, save, clear } = useConnectionSettings(service);
    await save(gespeichert);

    await clear();

    expect(settings.value).toEqual(defaultConnection());
    expect(settingsData.size + secretData.size).toBe(0);
  });

  it('meldet, ob "Kennwort merken" möglich ist', async () => {
    const mit = useConnectionSettings(stores(true).service);
    const ohne = useConnectionSettings(stores(false).service);

    await mit.load();
    await ohne.load();

    expect(mit.canRememberPassword.value).toBe(true);
    expect(ohne.canRememberPassword.value).toBe(false);
  });

  it('ist im Browser (ohne Electron-Brücke) kein Desktop', () => {
    expect(useConnectionSettings(stores().service).isDesktop).toBe(false);
  });
});
