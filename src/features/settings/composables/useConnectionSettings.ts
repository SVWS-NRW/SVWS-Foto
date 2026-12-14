import { ref, type Ref } from 'vue';
import { getElectronBridge, getSecretStorage, getSettingsStorage } from '@/shared/platform/platform';
import { CredentialStorageService } from '../services/credential-storage.service';
import { defaultConnection } from '../services/default-connection';
import type { StoredConnection } from '../types/connection.types';

/** Rückgabe von {@link useConnectionSettings}. */
export interface ConnectionSettings {
  readonly settings: Ref<StoredConnection>;
  readonly isReady: Ref<boolean>;
  /** Ob die Desktop-Anwendung läuft (nur dort gibt es z. B. die Zertifikatsoption). */
  readonly isDesktop: boolean;
  readonly canRememberPassword: Ref<boolean>;
  /** Lädt die gespeicherte Verbindung. */
  load(): Promise<void>;
  /** Speichert die Verbindung und übernimmt sie als aktuell. */
  save(next: StoredConnection): Promise<void>;
  /** Setzt die Verbindung auf die Vorgabe zurück. */
  clear(): Promise<void>;
}

/**
 * Reaktiver Zugriff auf die persistierten Verbindungseinstellungen.
 *
 * Kapselt das Laden/Speichern, damit Komponenten nur mit `settings` und den
 * Aktionen arbeiten. `isDesktop` steuert Optionen, die es nur in der
 * Desktop-Anwendung gibt (z. B. selbstsignierten Zertifikaten vertrauen);
 * `canRememberPassword` sagt, ob ein sicherer Kennwortspeicher vorhanden ist.
 */
export function useConnectionSettings(
  service: CredentialStorageService = new CredentialStorageService(getSettingsStorage(), getSecretStorage())
): ConnectionSettings {
  const settings = ref<StoredConnection>(defaultConnection());
  const isReady = ref(false);
  const isDesktop = getElectronBridge() !== null;
  const canRememberPassword = ref(false);

  async function load(): Promise<void> {
    settings.value = await service.load();
    canRememberPassword.value = await service.canRememberPassword();
    isReady.value = true;
  }

  async function save(next: StoredConnection): Promise<void> {
    await service.save(next);
    settings.value = next;
  }

  async function clear(): Promise<void> {
    await service.clear();
    settings.value = defaultConnection();
  }

  return { settings, isReady, isDesktop, canRememberPassword, load, save, clear };
}
