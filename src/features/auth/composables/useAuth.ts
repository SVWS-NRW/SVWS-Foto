import { ref, computed, type ComputedRef } from 'vue';
import { AuthService, type CredentialValidationError } from '../services/auth.service';
import { useSessionStore } from '@/stores/session.store';
import {
  ErrorPresentationService,
  type ErrorPresentation,
} from '@/shared/services/error-presentation.service';
import { useLogin, type LoginAction, type LoginState } from './useLogin';

/** Rückgabe von {@link useAuth}. */
export interface Auth extends LoginState {
  /**
   * Die Fehlermeldung, aufgeteilt in Kurzfassung und Volltext, damit der
   * Dialog nur eine Zeile zeigt und die Details erst auf Wunsch aufklappt.
   */
  readonly errorPresentation: ComputedRef<ErrorPresentation | null>;
  readonly isAuthenticated: ComputedRef<boolean>;
  /**
   * Validiert die Eingaben und meldet den Benutzer an.
   *
   * @param credentials - Rohwerte aus dem Anmeldeformular
   * @returns `true` bei erfolgreicher Anmeldung, sonst `false`
   */
  readonly login: LoginAction;
  /** Meldet den Benutzer ab. */
  logout(): void;
}

/**
 * Orchestriert die Anmeldung: Validierung, Login gegen SVWS, Laden der
 * Schuljahresabschnitte **und** der ersten Arbeitsbereichsdaten. Der Wechsel
 * in den Arbeitsbereich erfolgt erst, wenn alles geladen ist — schlägt ein
 * Schritt fehl, bleibt der Anwender mit Fehlermeldung auf der Anmeldeseite.
 *
 * Der Ablauf der Anmeldung selbst liegt in {@link useLogin}.
 *
 * @param auth - Anmeldedienst (vor allem für Tests austauschbar)
 */
export function useAuth(auth: AuthService = new AuthService()): Auth {
  const session = useSessionStore();
  const presentation = new ErrorPresentationService();
  const state: LoginState = {
    isLoading: ref(false),
    errorMessage: ref<string | null>(null),
    invalidFields: ref<CredentialValidationError[]>([]),
  };
  return {
    ...state,
    errorPresentation: computed(() =>
      state.errorMessage.value === null ? null : presentation.split(state.errorMessage.value)
    ),
    isAuthenticated: computed(() => session.isAuthenticated),
    login: useLogin(auth, state),
    logout: (): void => session.logout(auth),
  };
}
