<script setup lang="ts">
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import Checkbox from 'primevue/checkbox';
import Button from 'primevue/button';
import Message from 'primevue/message';
import { APP_INFO } from '@/features/about/app-info';
import AppLogo from '@/shared/components/AppLogo.vue';
import LoginErrorMessage from './LoginErrorMessage.vue';
import { useLoginForm } from '../composables/useLoginForm';
import { MANUAL_OPTION, useSchemaOptions } from '../composables/useSchemaOptions';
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

// Vorbelegung greift erst, wenn die gespeicherten Daten (asynchron) geladen sind.
const { fields: form, isUnencrypted, ensureScheme } = useLoginForm(() => props.initial);

const schemas = useSchemaOptions(
  () => form.baseUrl,
  () => form.trustSelfSigned,
  () => form.schema,
  (value) => {
    form.schema = value;
  }
);

function onSchemaSelect(event: Event): void {
  schemas.select((event.target as HTMLSelectElement).value);
}

/** Prüft, ob ein Feld vom Composable als fehlerhaft markiert wurde. */
function isInvalid(feld: CredentialValidationError): boolean {
  return props.invalidFields.includes(feld);
}
</script>

<template>
  <form class="login-card" @submit.prevent="emit('submit', { ...form })">
    <header class="login-card__header">
      <AppLogo :size="56" />
      <div class="login-card__identity">
        <h1>
          SVWS Foto <span class="login-card__version">v{{ APP_INFO.version }}</span>
        </h1>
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
      <Message v-if="isUnencrypted" severity="warn" size="small" icon="pi pi-exclamation-triangle">
        Unverschlüsselte Verbindung: Das Kennwort wird lesbar übertragen. Wenn möglich https:// verwenden.
      </Message>
      <label>
        Datenbankschema
        <span v-if="schemas.options.value.length > 0" class="login-card__select">
          <select
            class="p-inputtext"
            :class="{ 'p-invalid': isInvalid('schema') }"
            :value="schemas.selectValue.value"
            @change="onSchemaSelect"
          >
            <option value="" disabled>Datenbank wählen …</option>
            <option v-for="name in schemas.options.value" :key="name" :value="name">{{ name }}</option>
            <option :value="MANUAL_OPTION">Andere (manuell eingeben) …</option>
          </select>
          <i class="pi pi-chevron-down login-card__chevron" aria-hidden="true" />
        </span>
        <InputText v-if="schemas.showTextInput.value" v-model="form.schema" :invalid="isInvalid('schema')" />
      </label>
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
  width: min(32rem, 92vw);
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
  padding: 1.75rem 2.5rem;
  border-bottom: 1px solid var(--app-border);
}
.login-card__identity {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}
.login-card h1 {
  font-size: 1.6rem;
  font-weight: 600;
  line-height: 1.2;
  margin: 0;
}
.login-card__version {
  font-size: 0.8rem;
  font-weight: 400;
  color: var(--foto-muted);
  margin-left: 0.25rem;
}
.login-card__subtitle {
  font-size: 1rem;
  color: var(--foto-muted);
  margin: 0;
}

/* --- Formular --------------------------------------------------------------
   Ein gleichmäßiger Abstand zwischen den Feldblöcken, ein engerer zwischen
   Beschriftung und Feld — das ist der ganze Rhythmus. */
.login-card__body {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 2rem 2.5rem 2.5rem;
}
.login-card__body label {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  font-size: 1rem;
  color: var(--foto-muted);
}
.login-card__body label.login-card__checkbox {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
  color: var(--app-ink);
  margin-block: 0.15rem;
}
.login-card__select {
  position: relative;
  display: flex;
}
.login-card__select select {
  appearance: none;
  width: 100%;
  padding-right: 2.25rem;
  cursor: pointer;
}
.login-card__chevron {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.85rem;
  color: var(--foto-muted);
  pointer-events: none;
}
/* Der Anmelde-Schalter ist die einzige Handlung — er bekommt etwas Luft. */
.login-card__body :deep(.p-button) {
  margin-top: 0.25rem;
}
</style>
