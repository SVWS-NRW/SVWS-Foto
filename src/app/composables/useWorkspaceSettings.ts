import { onMounted, ref, type Ref } from 'vue';
import { useConnectionSettings } from '@/features/settings/composables/useConnectionSettings';
import { useConsentStatus } from '@/features/consent/composables/useConsentStatus';

/** Rückgabe von {@link useWorkspaceSettings}. */
export interface WorkspaceSettings {
  /** Zielgröße gespeicherter Fotos (längere Seite in Pixel). */
  readonly targetSize: Ref<number>;
  /** Nach dem Speichern der Einstellungen: Zielgröße übernehmen, Badges neu bewerten. */
  onSaved(newTargetSize: number): void;
}

/**
 * Die Einstellungen, die der Arbeitsbereich an seine Bereiche verteilt.
 *
 * Die gewählte Einwilligungsart reicht diese Anwendungsschicht an die Badges
 * weiter: Das Einwilligungs-Feature liest die Einstellungen bewusst nicht
 * selbst — sonst hingen beide Features gegenseitig aneinander.
 */
export function useWorkspaceSettings(): WorkspaceSettings {
  const { settings, load } = useConnectionSettings();
  const targetSize = ref(500);

  function applyEinwilligungsart(): void {
    try {
      useConsentStatus().setSelection(settings.value.einwilligungsart);
    } catch (cause: unknown) {
      // Ein Problem beim Badge darf weder Start noch Speichern aufhalten.
      console.error('Die Einwilligungsart konnte nicht übernommen werden:', cause);
    }
  }

  onMounted(async () => {
    await load().catch(() => undefined);
    targetSize.value = settings.value.targetSize;
    applyEinwilligungsart();
  });

  return {
    targetSize,
    onSaved: (newTargetSize): void => {
      targetSize.value = newTargetSize;
      applyEinwilligungsart();
    },
  };
}
