import type { Ref } from 'vue';
import type { AuthService, CredentialValidationError } from '../services/auth.service';
import type { LoginCredentials } from '@/shared/types/login.types';
import { useSessionStore } from '@/stores/session.store';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';
import { getElectronBridge } from '@/shared/platform/platform';
import { useConnectionPersistence, type PersistConnection } from './useConnectionPersistence';
import { useWorkspaceStart, type StartWorkspace } from './useWorkspaceStart';

/**
 * Meldung, wenn dem Benutzer **beide** Schreibrechte fehlen.
 *
 * Die SVWS-Namen stehen mit in der Meldung, damit die Administration sie ohne
 * Rückfrage vergeben kann. Ein Benutzer mit nur einem der beiden Rechte kommt
 * herein und arbeitet in seinem Personenkreis vollwertig.
 */
const FEHLENDE_KOMPETENZ =
  'Diesem Benutzer fehlt jedes Recht zum Ändern von Fotos: weder „Schüler ' +
  'Individualdaten / Ändern“ (SCHUELER_INDIVIDUALDATEN_AENDERN) noch ' +
  '„Lehrerdaten / Ändern“ (LEHRERDATEN_AENDERN). Ohne eines davon lassen sich ' +
  'keine Fotos speichern.';

/** Reaktiver Zustand der Anmeldung, den {@link useLogin} fortschreibt. */
export interface LoginState {
  readonly isLoading: Ref<boolean>;
  readonly errorMessage: Ref<string | null>;
  readonly invalidFields: Ref<CredentialValidationError[]>;
}

/** Rückgabe von {@link useLogin}: meldet an, `true` bei Erfolg. */
export type LoginAction = (credentials: LoginCredentials) => Promise<boolean>;

/**
 * Der Anmeldeablauf: Eingaben prüfen, beim SVWS-Server anmelden, Verbindung
 * merken, Schreibrechte prüfen und den Arbeitsbereich laden. Scheitert ein
 * Schritt nach der Anmeldung, wird wieder abgemeldet und die Meldung gesetzt.
 *
 * @param auth - Anmeldedienst
 * @param state - Zustand, in den Ladeanzeige und Meldungen geschrieben werden
 * @returns die Anmeldeaktion
 */
export function useLogin(auth: AuthService, state: LoginState): LoginAction {
  const session = useSessionStore();
  const errors = new ApiErrorMessageService();
  const steps: SignInSteps = {
    auth,
    state,
    session,
    persistConnection: useConnectionPersistence(),
    startWorkspace: useWorkspaceStart(),
  };

  return async function login(credentials: LoginCredentials): Promise<boolean> {
    const validated = validate(auth, state, credentials);
    if (validated === null) {
      return false;
    }
    state.isLoading.value = true;
    try {
      return await signIn(steps, validated);
    } catch (cause: unknown) {
      session.logout(auth);
      state.errorMessage.value = errors.toMessage(cause);
      return false;
    } finally {
      state.isLoading.value = false;
    }
  };
}

/** Setzt alte Meldungen zurück und prüft die Eingaben; `null` markiert die fehlenden Felder. */
function validate(
  auth: AuthService,
  state: LoginState,
  credentials: LoginCredentials
): LoginCredentials | null {
  state.errorMessage.value = null;
  state.invalidFields.value = [];
  const validated = auth.validate(credentials);
  if (!validated.ok) {
    state.invalidFields.value = validated.error;
    state.errorMessage.value = 'Bitte füllen Sie die markierten Felder aus.';
    return null;
  }
  return validated.value;
}

/** Was {@link signIn} braucht. */
interface SignInSteps {
  readonly auth: AuthService;
  readonly state: LoginState;
  readonly session: ReturnType<typeof useSessionStore>;
  readonly persistConnection: PersistConnection;
  readonly startWorkspace: StartWorkspace;
}

/** Meldet die geprüften Zugangsdaten an; `false`, wenn jedes Schreibrecht fehlt. */
async function signIn(steps: SignInSteps, credentials: LoginCredentials): Promise<boolean> {
  const { auth, state, session } = steps;
  await getElectronBridge()?.setTrustSelfSigned(
    new URL(credentials.baseUrl).origin,
    credentials.trustSelfSigned
  );
  await session.login(credentials, auth);
  // Verbindung merken, sobald die Zugangsdaten gültig sind — auch wenn das
  // anschließende Laden der Daten scheitert.
  await steps.persistConnection(credentials);
  if (!session.canEditAnywhere) {
    // Ohne jedes Schreibrecht ist SVWS Foto zwecklos: Ansehen kann man
    // die Bilder im SVWS-Client, speichern hier aber nichts.
    session.logout(auth);
    state.errorMessage.value = FEHLENDE_KOMPETENZ;
    return false;
  }
  await steps.startWorkspace();
  return true;
}
