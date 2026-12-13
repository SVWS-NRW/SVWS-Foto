import type { SecretStorage, SettingsStorage } from '@/shared/platform/platform.types';
import type { EinwilligungsartWahl } from '@/features/consent/services/consent.service';
import type { StoredConnection } from '../types/connection.types';
import { defaultConnection } from './default-connection';

/** Schlüssel der Verbindungseinstellungen in der {@link SettingsStorage}. */
const SETTINGS_KEY = 'svws-foto.connection';
/** Schlüssel des Kennworts im {@link SecretStorage}. */
const PASSWORD_KEY = 'svws-foto.password';

/**
 * Speichert Serververbindung, Benutzername und die Default-Zielgröße.
 *
 * Das Kennwort wird nur abgelegt, wenn der Anwender es ausdrücklich wünscht —
 * und dann ausschließlich im {@link SecretStorage} (Electron-Tresor), nie in den
 * Einstellungen und nie im `localStorage`. Im Browser gibt es keinen sicheren
 * Speicher; dort wird das Kennwort nicht angeboten.
 */
export class CredentialStorageService {
  constructor(
    private readonly settings: SettingsStorage,
    private readonly secrets: SecretStorage
  ) {}

  /** Meldet, ob ein Kennwort sicher gespeichert werden kann (nur mit Tresor, nie im Browser). */
  canRememberPassword(): Promise<boolean> {
    return this.secrets.isAvailable();
  }

  /**
   * Lädt die gespeicherten Verbindungseinstellungen.
   *
   * @returns die gespeicherten Werte oder {@link defaultConnection}
   * @remarks Fremd beschriebene oder beschädigte Einträge werden ignoriert,
   *          statt die Anwendung mit ungültigen Daten zu starten.
   */
  async load(): Promise<StoredConnection> {
    const parsed = this.parse(this.settings.load(SETTINGS_KEY));
    if (parsed === null) {
      return defaultConnection();
    }
    return { ...parsed, password: await this.loadPassword() };
  }

  /**
   * Speichert die Verbindungseinstellungen.
   *
   * @param connection - zu speichernde Werte; `password: null` löscht das Kennwort
   */
  async save(connection: StoredConnection): Promise<void> {
    const { password, ...rest } = connection;
    this.settings.save(SETTINGS_KEY, rest);
    if (password !== null && (await this.secrets.isAvailable())) {
      await this.secrets.set(PASSWORD_KEY, password);
    } else {
      await this.secrets.remove(PASSWORD_KEY);
    }
  }

  /** Löscht alle gespeicherten Verbindungseinstellungen inkl. Kennwort. */
  async clear(): Promise<void> {
    this.settings.remove(SETTINGS_KEY);
    await this.secrets.remove(PASSWORD_KEY);
  }

  private async loadPassword(): Promise<string | null> {
    return (await this.secrets.isAvailable()) ? this.secrets.get(PASSWORD_KEY) : null;
  }

  /** Validiert unbekannte Daten aus dem Speicher, statt ihnen zu vertrauen. */
  private parse(raw: unknown): Omit<StoredConnection, 'password'> | null {
    if (typeof raw !== 'object' || raw === null) {
      return null;
    }
    const { baseUrl, schema, username, rememberPassword, targetSize, trustSelfSigned, einwilligungsart } =
      raw as Record<string, unknown>;

    if (typeof baseUrl !== 'string' || typeof schema !== 'string' || typeof username !== 'string') {
      return null;
    }
    return {
      baseUrl,
      schema,
      username,
      rememberPassword: rememberPassword === true,
      targetSize: typeof targetSize === 'number' ? targetSize : defaultConnection().targetSize,
      trustSelfSigned: trustSelfSigned === true,
      einwilligungsart: this.parseEinwilligungsart(einwilligungsart),
    };
  }

  /** Nur die drei zulässigen Formen zulassen; alles andere gilt als „automatisch“. */
  private parseEinwilligungsart(raw: unknown): EinwilligungsartWahl {
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return raw;
    }
    return raw === 'none' ? 'none' : 'auto';
  }
}
