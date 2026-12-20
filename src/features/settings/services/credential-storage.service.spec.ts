import { describe, it, expect, vi, afterEach } from 'vitest';
import type { SecretStorage, SettingsStorage } from '@/shared/platform/platform.types';
import { CredentialStorageService } from './credential-storage.service';
import { defaultConnection } from './default-connection';
import type { StoredConnection } from '../types/connection.types';

/** In-Memory-Einstellungen. */
function settingsStore(): SettingsStorage & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>();
  return {
    data,
    load: (key) => data.get(key),
    save: (key, value) => void data.set(key, JSON.parse(JSON.stringify(value))),
    remove: (key) => void data.delete(key),
  };
}

/** In-Memory-Tresor; `available=false` bildet den Browser nach. */
function secretStore(available = true): SecretStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    isAvailable: async () => available,
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
    remove: async (key) => void data.delete(key),
  };
}

const complete: StoredConnection = {
  baseUrl: 'https://svws.test',
  schema: 'gymabc',
  username: 'lehrer',
  password: 'geheim',
  rememberPassword: true,
  targetSize: 400,
  trustSelfSigned: true,
  einwilligungsart: 12,
};

function setup(settings = settingsStore(), secrets = secretStore()) {
  return { settings, secrets, service: new CredentialStorageService(settings, secrets) };
}

afterEach(() => vi.unstubAllGlobals());

describe('CredentialStorageService.save', () => {
  it('speichert das Kennwort nie in den Einstellungen', async () => {
    const { service, settings, secrets } = setup();

    await service.save(complete);

    const stored = settings.data.get('svws-foto.connection') as Record<string, unknown>;
    expect(stored).not.toHaveProperty('password');
    expect(JSON.stringify([...settings.data])).not.toContain('geheim');
    expect(secrets.data.get('svws-foto.password')).toContain('geheim');
  });

  it('speichert die Einstellungen unter den internen Feldnamen', async () => {
    const { service, settings } = setup();

    await service.save(complete);

    expect(settings.data.get('svws-foto.connection')).toMatchObject({
      targetSize: 400,
      trustSelfSigned: true,
    });
  });

  it('löscht das Kennwort, wenn der Anwender es nicht merken lässt', async () => {
    const { service, secrets } = setup();
    await service.save(complete);

    await service.save({ ...complete, password: null });

    expect(secrets.data.has('svws-foto.password')).toBe(false);
  });

  it('legt ohne sicheren Speicher kein Kennwort ab', async () => {
    const { service, secrets } = setup(settingsStore(), secretStore(false));

    await service.save(complete);

    expect(secrets.data.size).toBe(0);
  });
});

describe('CredentialStorageService.load', () => {
  it('liefert die gespeicherten Werte samt Kennwort', async () => {
    const { service } = setup();
    await service.save(complete);

    await expect(service.load()).resolves.toEqual(complete);
  });

  it('liefert das Kennwort nicht, wenn der sichere Speicher fehlt', async () => {
    const settings = settingsStore();
    await setup(settings).service.save(complete);

    await expect(setup(settings, secretStore(false)).service.load()).resolves.toMatchObject({
      password: null,
    });
  });

  it('liefert das Kennwort nicht, wenn die gespeicherte Verbindung verändert wurde', async () => {
    // Die Einstellungen liegen unverschlüsselt; wer dort die Serveradresse
    // umschreibt, darf das gemerkte Kennwort nicht an seinen Server bekommen.
    const settings = settingsStore();
    const secrets = secretStore();
    await setup(settings, secrets).service.save(complete);
    const stored = settings.data.get('svws-foto.connection') as Record<string, unknown>;
    settings.data.set('svws-foto.connection', { ...stored, baseUrl: 'https://fremd.test' });

    await expect(setup(settings, secrets).service.load()).resolves.toMatchObject({
      baseUrl: 'https://fremd.test',
      password: null,
    });
  });

  it('verwirft ein Kennwort ohne Bindung an eine Verbindung (frühere Ablage)', async () => {
    const settings = settingsStore();
    const secrets = secretStore();
    await setup(settings, secrets).service.save(complete);
    secrets.data.set('svws-foto.password', 'geheim');

    await expect(setup(settings, secrets).service.load()).resolves.toMatchObject({ password: null });
  });

  it('liefert Standardwerte, wenn nichts gespeichert ist', async () => {
    await expect(setup().service.load()).resolves.toEqual(defaultConnection());
  });

  it('fällt bei unbrauchbarer Zielgröße auf den Standard zurück', async () => {
    const { service, settings } = setup();
    settings.data.set('svws-foto.connection', { ...complete, password: undefined, targetSize: 'groß' });

    await expect(service.load()).resolves.toMatchObject({ targetSize: defaultConnection().targetSize });
  });

  it('normalisiert die Zertifikats-Option auf einen Boolean', async () => {
    const { service, settings } = setup();
    settings.data.set('svws-foto.connection', { baseUrl: 'x', schema: 'y', username: 'z' });

    await expect(service.load()).resolves.toMatchObject({ trustSelfSigned: false });
  });

  it.each([[null], ['kaputt'], [42], [{ baseUrl: 1 }], [{ baseUrl: 'x', schema: 'y' }]])(
    'ignoriert beschädigte Daten (%s)',
    async (raw) => {
      const { service, settings } = setup();
      settings.data.set('svws-foto.connection', raw);

      await expect(service.load()).resolves.toEqual(defaultConnection());
    }
  );
});

describe('CredentialStorageService.canRememberPassword', () => {
  it('bietet "Kennwort merken" nicht an, wenn kein sicherer Speicher da ist', async () => {
    await expect(setup(settingsStore(), secretStore(false)).service.canRememberPassword()).resolves.toBe(
      false
    );
  });

  it('bietet es mit Tresor an', async () => {
    await expect(setup().service.canRememberPassword()).resolves.toBe(true);
  });
});

describe('CredentialStorageService.clear', () => {
  it('löscht Einstellungen und Kennwort', async () => {
    const { service, settings, secrets } = setup();
    await service.save(complete);

    await service.clear();

    expect(settings.data.size).toBe(0);
    expect(secrets.data.size).toBe(0);
  });
});

describe('CredentialStorageService Einwilligungsart', () => {
  async function loadWith(einwilligungsart: unknown) {
    const { service, settings } = setup();
    settings.data.set('svws-foto.connection', {
      baseUrl: 'https://x',
      schema: 's',
      username: 'u',
      einwilligungsart,
    });
    return (await service.load()).einwilligungsart;
  }

  it('fällt ohne gespeicherten Wert auf "automatisch" zurück', async () => {
    expect(await loadWith(undefined)).toBe('auto');
  });

  it('liest eine gespeicherte ID', async () => {
    expect(await loadWith(7)).toBe(7);
  });

  it('liest die ausdrückliche Abwahl', async () => {
    expect(await loadWith('none')).toBe('none');
  });

  it.each([['unsinn'], [true], [null], [Number.NaN]])('behandelt %s als "automatisch"', async (wert) => {
    expect(await loadWith(wert)).toBe('auto');
  });
});

describe('CredentialStorageService.load mit SVWS-Tools-Vorbelegung', () => {
  it('lässt Serveradresse und Schema der Tools vor den gespeicherten gelten', async () => {
    const { service, settings } = setup();
    await service.save({ ...complete, rememberPassword: false, password: null });
    vi.stubGlobal('SVWS_TOOLS_CONFIG', { serverUrl: 'https://tools.test', schema: 'toolsschema' });

    const loaded = await service.load();

    expect(loaded).toMatchObject({
      baseUrl: 'https://tools.test',
      schema: 'toolsschema',
      username: 'lehrer',
    });
    expect(settings.data.size).toBe(1);
  });

  it('gibt das gemerkte Kennwort nicht an einen anderen Server aus der Vorbelegung', async () => {
    const { service } = setup();
    await service.save(complete);
    vi.stubGlobal('SVWS_TOOLS_CONFIG', { serverUrl: 'https://tools.test' });

    expect((await service.load()).password).toBeNull();
  });
});
