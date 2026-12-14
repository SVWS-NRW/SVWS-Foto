import { useAuth } from '@/features/auth/composables/useAuth';
import { useConsentStatus } from '@/features/consent/composables/useConsentStatus';

/**
 * Das Abmelden aus dem Arbeitsbereich.
 *
 * Die Sitzung räumt ihre Stores selbst ab; der Einwilligungs-Zwischenspeicher
 * gehört dagegen einem Feature und liegt als gemeinsame Instanz auf
 * Modulebene. Ihn verwirft deshalb diese Anwendungsschicht — sonst zeigte die
 * nächste Sitzung den Einwilligungsstatus der vorigen Schule für dieselbe ID.
 *
 * @returns die Abmeldeaktion
 */
export function useWorkspaceLogout(): () => void {
  const { logout } = useAuth();
  return (): void => {
    logout();
    useConsentStatus().reset();
  };
}
