import { ref, type Ref } from 'vue';
import { EinwilligungenApiService } from '@/shared/api/einwilligungen-api.service';
import type { EinwilligungsartWahl } from '@/features/consent/services/consent.service';
import {
  EinwilligungsartOptionsService,
  type EinwilligungsartOption,
} from '../services/einwilligungsart-options.service';
import type { StoredConnection } from '../types/connection.types';
import { useConnectionSettings } from './useConnectionSettings';

/** Rückgabe von {@link useSettingsForm}. */
export interface SettingsForm {
  /** Zielgröße; `null`, sobald das Feld geleert wird (InputNumber). */
  readonly targetSize: Ref<number | null>;
  readonly kennwortMerken: Ref<boolean>;
  readonly einwilligungsart: Ref<EinwilligungsartWahl>;
  /** Auswahlliste: „automatisch“, „keine“ und die Arten der Schule. */
  readonly einwilligungsartOptionen: Ref<EinwilligungsartOption[]>;
  readonly einwilligungsartHinweis: Ref<string | null>;
  readonly saveError: Ref<string | null>;
  readonly isSaving: Ref<boolean>;
  readonly canRememberPassword: Ref<boolean>;
  /** Ob die Desktop-Anwendung läuft; im Browser entfällt „Kennwort merken“ ganz. */
  readonly isDesktop: boolean;
  /** Lädt die gespeicherten Werte und den Einwilligungskatalog ins Formular. */
  open(): Promise<void>;
  /**
   * Speichert die Einstellungen.
   *
   * @returns die gespeicherte Zielgröße; `null`, wenn das Speichern scheiterte
   *          (die Meldung steht dann in `saveError`)
   */
  submit(): Promise<number | null>;
}

/**
 * Formularzustand des Einstellungsdialogs.
 *
 * Ein Fehlschlag beim Speichern bleibt sichtbar und lässt den Dialog offen —
 * vorher lief er in eine unbehandelte Zusage, und für den Anwender „passierte
 * einfach nichts".
 */
export function useSettingsForm(): SettingsForm {
  const { settings, load, save, canRememberPassword, isDesktop } = useConnectionSettings();
  const form = {
    targetSize: ref<number | null>(500),
    kennwortMerken: ref(false),
    einwilligungsart: ref<EinwilligungsartWahl>('auto'),
    saveError: ref<string | null>(null),
    isSaving: ref(false),
  };
  const katalog = useEinwilligungsartOptionen();

  async function open(): Promise<void> {
    form.saveError.value = null;
    await load().catch(() => undefined);
    form.targetSize.value = settings.value.targetSize;
    // Ohne sicheren Speicher ist das Häkchen gesperrt — es darf dann auch nicht gesetzt erscheinen.
    form.kennwortMerken.value = canRememberPassword.value && settings.value.rememberPassword;
    form.einwilligungsart.value = settings.value.einwilligungsart;
    await katalog.load();
  }

  async function submit(): Promise<number | null> {
    form.saveError.value = null;
    form.isSaving.value = true;
    const savedSize = form.targetSize.value ?? settings.value.targetSize;
    try {
      const rememberPassword = canRememberPassword.value && form.kennwortMerken.value;
      await save(withForm(settings.value, form, { targetSize: savedSize, rememberPassword }));
      return savedSize;
    } catch (cause: unknown) {
      console.error('Die Einstellungen konnten nicht gespeichert werden:', cause);
      form.saveError.value = 'Die Einstellungen konnten nicht gespeichert werden. Bitte erneut versuchen.';
      return null;
    } finally {
      form.isSaving.value = false;
    }
  }

  return { ...form, ...katalog.state, canRememberPassword, isDesktop, open, submit };
}

/**
 * Die gespeicherte Verbindung mit den Werten des Formulars. `rememberPassword`
 * ist bereits gegen den sicheren Speicher geprüft — ohne ihn nie `true`.
 */
function withForm(
  bisher: StoredConnection,
  form: Pick<SettingsForm, 'einwilligungsart'>,
  values: { targetSize: number; rememberPassword: boolean }
): StoredConnection {
  return {
    ...bisher,
    targetSize: values.targetSize,
    rememberPassword: values.rememberPassword,
    password: values.rememberPassword ? bisher.password : null,
    einwilligungsart: form.einwilligungsart.value,
  };
}

/**
 * Holt die Einwilligungsarten der Schule. Ohne Verbindung (Dialog vor der
 * Anmeldung) bleibt die Liste leer und die bisherige Wahl erhalten.
 */
function useEinwilligungsartOptionen(): {
  state: Pick<SettingsForm, 'einwilligungsartOptionen' | 'einwilligungsartHinweis'>;
  load(): Promise<void>;
} {
  const api = new EinwilligungenApiService();
  const options = new EinwilligungsartOptionsService();
  const state = {
    einwilligungsartOptionen: ref<EinwilligungsartOption[]>([]),
    einwilligungsartHinweis: ref<string | null>(null),
  };
  return {
    state,
    async load(): Promise<void> {
      state.einwilligungsartHinweis.value = null;
      try {
        state.einwilligungsartOptionen.value = options.build(await api.getEinwilligungsarten());
      } catch {
        state.einwilligungsartOptionen.value = [];
        state.einwilligungsartHinweis.value =
          'Die Einwilligungsarten konnten nicht geladen werden — die bisherige Einstellung bleibt bestehen.';
      }
    },
  };
}
