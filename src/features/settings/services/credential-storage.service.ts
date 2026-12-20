import type { SecretStorage, SettingsStorage } from '@/shared/platform/platform.types';
import type { EinwilligungsartWahl } from '@/features/consent/services/consent.service';
import type { StoredConnection } from '../types/connection.types';
import { defaultConnection } from './default-connection';
import { readSvwsToolsConfig } from './svws-tools-config';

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
    // Die Vorbelegung der SVWS-Tools gilt vor dem Gespeicherten. Das Kennwort
    // wird erst danach geholt: Es gehört nur zur Verbindung, die wirklich gilt.
    const tools = readSvwsToolsConfig();
    const connection = {
      ...parsed,
      baseUrl: tools.serverUrl ?? parsed.baseUrl,
      schema: tools.schema ?? parsed.schema,
    };
    return { ...connection, password: await this.loadPassword(connection) };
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
      await this.secrets.set(PASSWORD_KEY, JSON.stringify({ ...bindingOf(connection), password }));
    } else {
      await this.secrets.remove(PASSWORD_KEY);
    }
  }

  /** Löscht alle gespeicherten Verbindungseinstellungen inkl. Kennwort. */
  async clear(): Promise<void> {
    this.settings.remove(SETTINGS_KEY);
    await this.secrets.remove(PASSWORD_KEY);
  }

  /**
   * Das gemerkte Kennwort — nur, wenn es zu **dieser** Verbindung gehört. Die
   * Einstellungen liegen unverschlüsselt; die Bindung steckt deshalb mit im
   * Tresor, damit eine umgeschriebene Serveradresse das Kennwort nicht erhält.
   */
  private async loadPassword(connection: PasswordBinding): Promise<string | null> {
    if (!(await this.secrets.isAvailable())) {
      return null;
    }
    const stored = parseBoundPassword(await this.secrets.get(PASSWORD_KEY));
    return stored !== null && sameBinding(stored, connection) ? stored.password : null;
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

/** Die Verbindung, an die ein gemerktes Kennwort gebunden ist. */
type PasswordBinding = Pick<StoredConnection, 'baseUrl' | 'schema' | 'username'>;

function bindingOf({ baseUrl, schema, username }: PasswordBinding): PasswordBinding {
  return { baseUrl, schema, username };
}

function sameBinding(a: PasswordBinding, b: PasswordBinding): boolean {
  return a.baseUrl === b.baseUrl && a.schema === b.schema && a.username === b.username;
}

/** Liest den Tresoreintrag; ein Kennwort ohne Bindung (frühere Ablage) zählt als keins. */
function parseBoundPassword(raw: string | null): (PasswordBinding & { password: string }) | null {
  try {
    const value: unknown = JSON.parse(raw ?? '');
    if (typeof value !== 'object' || value === null) {
      return null;
    }
    const { baseUrl, schema, username, password } = value as Record<string, unknown>;
    if ([baseUrl, schema, username, password].some((part) => typeof part !== 'string')) {
      return null;
    }
    return { baseUrl, schema, username, password } as PasswordBinding & { password: string };
  } catch {
    return null;
  }
}
