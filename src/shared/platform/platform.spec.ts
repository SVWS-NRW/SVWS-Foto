import { afterEach, describe, expect, it } from 'vitest';
import type { SvwsFotoBridge } from './electron-bridge.types';
import { getElectronBridge, getPlatformFiles, getSecretStorage, getSettingsStorage } from './platform';

describe('platform', () => {
  afterEach(() => {
    delete window.svwsFoto;
  });

  it('liefert im Browser keine Brücke und eine wirkungslose Geheimnisablage', async () => {
    expect(getElectronBridge()).toBeNull();
    await expect(getSecretStorage().isAvailable()).resolves.toBe(false);
  });

  it('nutzt unter Electron die Geheimnisablage der Brücke', () => {
    const bridge: SvwsFotoBridge = {
      secrets: {
        isAvailable: async () => true,
        get: async () => null,
        set: async () => undefined,
        remove: async () => undefined,
      },
      setTrustSelfSigned: async () => undefined,
      readImpressum: async () => null,
    };
    window.svwsFoto = bridge;

    expect(getElectronBridge()).toBe(bridge);
    expect(getSecretStorage()).toBe(bridge.secrets);
  });

  it('liefert Datei- und Einstellungsablage', () => {
    expect(typeof getPlatformFiles().pickPhotoFolder).toBe('function');
    expect(typeof getSettingsStorage().load).toBe('function');
  });
});
