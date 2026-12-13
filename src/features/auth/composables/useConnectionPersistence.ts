import { useConnectionSettings } from '@/features/settings/composables/useConnectionSettings';
import type { LoginCredentials } from '@/shared/types/login.types';

/** Rückgabe von {@link useConnectionPersistence}: merkt eine gültige Verbindung. */
export type PersistConnection = (credentials: LoginCredentials) => Promise<void>;

/**
 * Merkt sich Serveradresse, Schema und Benutzername für die nächste
 * Anmeldung. Das Kennwort geht nur dann in den sicheren Speicher, wenn der
 * Anwender „Kennwort merken“ gewählt hat (im Browser nie). Ein Fehlschlag
 * darf den Login nicht scheitern lassen.
 *
 * @returns die Aktion, die eine Verbindung merkt; sie wirft nie
 */
export function useConnectionPersistence(): PersistConnection {
  const connectionSettings = useConnectionSettings();
  return async (credentials) => {
    try {
      await connectionSettings.load();
      const bisher = connectionSettings.settings.value;
      await connectionSettings.save({
        ...bisher,
        baseUrl: credentials.baseUrl,
        schema: credentials.schema,
        username: credentials.username,
        password: bisher.rememberPassword ? credentials.password : null,
        trustSelfSigned: credentials.trustSelfSigned,
      });
    } catch {
      // Persistenz ist optional; ein Fehler hier ist unkritisch.
    }
  };
}
