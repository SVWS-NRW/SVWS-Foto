import { computed, reactive, watch, type ComputedRef } from 'vue';
import { LoginFormService } from '../services/login-form.service';
import type { LoginCredentials } from '@/shared/types/login.types';

/** Bearbeitbare (nicht readonly) Sicht auf die Zugangsdaten für `v-model`. */
export type EditableCredentials = { -readonly [K in keyof LoginCredentials]: LoginCredentials[K] };

/** Rückgabe von {@link useLoginForm}. */
export interface LoginFormState {
  /** Die Eingaben der Maske. */
  readonly fields: EditableCredentials;
  /** Ob die Serveradresse das Kennwort unverschlüsselt übertragen würde. */
  readonly isUnencrypted: ComputedRef<boolean>;
  /** Hält das `https://` vorgegeben: leert der Anwender das Schema, wird es ergänzt. */
  ensureScheme(): void;
}

const service = new LoginFormService();

/**
 * Zustand der Anmeldemaske.
 *
 * Ein gemerktes Kennwort gehört zu genau einer Verbindung. Ändert der
 * Anwender Server, Schema oder Benutzer, wird es aus dem Feld genommen —
 * sonst ginge es per Basic Auth an den neu eingetragenen Server. Ein selbst
 * eingetipptes Kennwort bleibt dagegen stehen.
 *
 * @param initial - liefert die Vorbelegung; sie kommt asynchron aus dem Speicher
 */
export function useLoginForm(initial: () => LoginCredentials): LoginFormState {
  const fields = reactive<EditableCredentials>({ ...initial() });
  let gemerkt: LoginCredentials = initial();

  watch(
    initial,
    (next) => {
      gemerkt = { ...next };
      Object.assign(fields, next);
    },
    { deep: true }
  );

  watch(
    () => [fields.baseUrl, fields.schema, fields.username],
    () => {
      const isPrefilled = gemerkt.password !== '' && fields.password === gemerkt.password;
      if (isPrefilled && !service.isSameConnection(gemerkt, fields)) {
        fields.password = '';
      }
    }
  );

  return {
    fields,
    isUnencrypted: computed(() => service.isUnencrypted(fields.baseUrl)),
    ensureScheme(): void {
      if (!/^https?:\/\//i.test(fields.baseUrl)) {
        fields.baseUrl = `https://${fields.baseUrl.replace(/^\/+/, '')}`;
      }
    },
  };
}
