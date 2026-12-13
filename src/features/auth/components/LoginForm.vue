<script setup lang="ts">
import { reactive, watch } from 'vue';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import Checkbox from 'primevue/checkbox';
import Button from 'primevue/button';
import AppLogo from '@/shared/components/AppLogo.vue';
import LoginErrorMessage from './LoginErrorMessage.vue';
import type { ErrorPresentation } from '@/shared/services/error-presentation.service';
import type { LoginCredentials } from '@/shared/types/login.types';
import type { CredentialValidationError } from '../services/auth.service';

const props = defineProps<{
  isLoading: boolean;
  error: ErrorPresentation | null;
  invalidFields: CredentialValidationError[];
  initial: LoginCredentials;
  /** Zertifikats-Option nur in der Desktop-Anwendung anzeigen. */
  showTrustOption?: boolean;
}>();
const emit = defineEmits<{ submit: [credentials: LoginCredentials] }>();

/** Bearbeitbare (nicht readonly) Sicht auf die Zugangsdaten für `v-model`. */
type EditableCredentials = { -readonly [K in keyof LoginCredentials]: LoginCredentials[K] };
const form = reactive<EditableCredentials>({ ...props.initial });

// Vorbelegung greift erst, wenn die gespeicherten Daten (asynchron) geladen sind.
watch(
  () => props.initial,
  (next) => Object.assign(form, next),
  { deep: true }
);

/** Prüft, ob ein Feld vom Composable als fehlerhaft markiert wurde. */
function isInvalid(feld: CredentialValidationError): boolean {
  return props.invalidFields.includes(feld);
}

/** Hält das `https://` vorgegeben: leert der Anwender das Schema, wird es ergänzt. */
function ensureScheme(): void {
  if (!/^https?:\/\//i.test(form.baseUrl)) {
    form.baseUrl = `https://${form.baseUrl.replace(/^\/+/, '')}`;
  }
}
</script>

<template>
  <form class="login-card" @submit.prevent="emit('submit', { ...form })">
    <header class="login-card__header">
      <AppLogo :size="40" />
      <div class="login-card__identity">
        <h1>SVWS Foto</h1>
        <p class="login-card__subtitle">Anmeldung am SVWS-Server</p>
      </div>
    </header>

    <div class="login-card__body">
      <label>
        Serveradresse
        <InputText
          v-model="form.baseUrl"
          :invalid="isInvalid('baseUrl')"
          placeholder="https://…"
          @blur="ensureScheme"
        />
      </label>
      <label>Datenbankschema<InputText v-model="form.schema" :invalid="isInvalid('schema')" /></label>
      <label>Benutzername<InputText v-model="form.username" :invalid="isInvalid('username')" /></label>
      <label>Kennwort<Password v-model="form.password" :feedback="false" toggle-mask fluid /></label>

      <label v-if="showTrustOption" class="login-card__checkbox">
        <Checkbox v-model="form.trustSelfSigned" binary />
        Zertifikat vertrauen (selbstsigniert)
      </label>

      <LoginErrorMessage v-if="error" :error="error" />

      <Button type="submit" label="Anmelden" :loading="isLoading" />
    </div>
  </form>
</template>

<style scoped>
/* --- Karte -----------------------------------------------------------------
   Eine erhabene Fläche auf dem eingelassenen Fensterhintergrund (Tokens siehe
   app/styles/theme.css). Radius und Schatten sind dieselben wie beim Dialog,
   damit die Anmeldung wie ein natives Fenster wirkt und nicht wie eine
   Web-Card. */
.login-card {
  width: min(24rem, 90vw);
  background: var(--surface);
  border-radius: var(--p-border-radius-xl, 7px);
  box-shadow: var(--foto-shadow-raised);
  overflow: hidden;
}

/* --- Kopfbereich -----------------------------------------------------------
   Bildmarke links, Titel und gedämpfte Unterzeile rechts; die Trennlinie
   setzt den Kopf gegen das Formular ab. */
.login-card__header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--app-border);
}
.login-card__identity {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}
.login-card h1 {
  font-size: 1.15rem;
  font-weight: 600;
  line-height: 1.2;
  margin: 0;
}
.login-card__subtitle {
  font-size: 0.85rem;
  color: var(--foto-muted);
  margin: 0;
}

/* --- Formular --------------------------------------------------------------
   Ein gleichmäßiger Abstand zwischen den Feldblöcken, ein engerer zwischen
   Beschriftung und Feld — das ist der ganze Rhythmus. */
.login-card__body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.25rem 1.5rem 1.5rem;
}
.login-card__body label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--foto-muted);
}
.login-card__body label.login-card__checkbox {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
  color: var(--app-ink);
  margin-block: 0.15rem;
}
/* Der Anmelde-Schalter ist die einzige Handlung — er bekommt etwas Luft. */
.login-card__body :deep(.p-button) {
  margin-top: 0.25rem;
}
</style>
