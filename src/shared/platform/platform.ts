import { BrowserFilesService } from './browser-files.service';
import type { SvwsFotoBridge } from './electron-bridge.types';
import type { PlatformFiles, SecretStorage, SettingsStorage } from './platform.types';
import { NoopSecretStorage } from './secret-storage.service';
import { LocalSettingsStorage } from './settings-storage.service';

const platformFiles = new BrowserFilesService();
const settingsStorage = new LocalSettingsStorage();
const browserSecrets = new NoopSecretStorage();

/** Liefert die Electron-Brücke oder `null` im Browser. */
export function getElectronBridge(): SvwsFotoBridge | null {
  return typeof window === 'undefined' ? null : (window.svwsFoto ?? null);
}

/** Dateizugriff der aktuellen Plattform. */
export function getPlatformFiles(): PlatformFiles {
  return platformFiles;
}

/** Ablage für Einstellungen. */
export function getSettingsStorage(): SettingsStorage {
  return settingsStorage;
}

/** Geheimnisablage: Electron-Tresor oder im Browser eine wirkungslose Ablage. */
export function getSecretStorage(): SecretStorage {
  return getElectronBridge()?.secrets ?? browserSecrets;
}
