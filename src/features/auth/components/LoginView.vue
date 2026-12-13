<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import Button from 'primevue/button';
import LoginForm from './LoginForm.vue';
import LegalLinks from '@/features/legal/components/LegalLinks.vue';
import { useAuth } from '../composables/useAuth';
import { useTheme } from '@/shared/composables/useTheme';
import { useConnectionSettings } from '@/features/settings/composables/useConnectionSettings';
import type { LoginCredentials } from '@/shared/types/login.types';

const router = useRouter();
const { isLoading, errorPresentation, invalidFields, login } = useAuth();
const { settings, load, isDesktop } = useConnectionSettings();
// Hell/Dunkel-Umschalter – auch schon vor dem Login erreichbar.
const { isDark, toggle: toggleTheme } = useTheme();

const initial = ref<LoginCredentials>({
  baseUrl: settings.value.baseUrl,
  schema: '',
  username: '',
  password: '',
  trustSelfSigned: false,
});

// Vorbelegen mit den zuletzt gespeicherten Verbindungsdaten (Kennwort optional).
onMounted(async () => {
  await load().catch(() => undefined);
  initial.value = {
    baseUrl: settings.value.baseUrl || 'https://',
    schema: settings.value.schema,
    username: settings.value.username,
    password: settings.value.password ?? '',
    trustSelfSigned: settings.value.trustSelfSigned,
  };
});

async function onSubmit(credentials: LoginCredentials): Promise<void> {
  if (await login(credentials)) {
    await router.push({ name: 'workspace' });
  }
}
</script>

<template>
  <main class="login-view">
    <Button
      v-tooltip.left="isDark ? 'Helles Design' : 'Dunkles Design'"
      class="theme-toggle"
      :icon="isDark ? 'pi pi-sun' : 'pi pi-moon'"
      text
      rounded
      :aria-label="isDark ? 'Helles Design' : 'Dunkles Design'"
      @click="toggleTheme"
    />
    <div class="login-view__column">
      <LoginForm
        :is-loading="isLoading"
        :error="errorPresentation"
        :invalid-fields="invalidFields"
        :initial="initial"
        :show-trust-option="isDesktop"
        @submit="onSubmit"
      />
      <LegalLinks />
    </div>
  </main>
</template>

<style scoped>
.login-view {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  /* Kein eigener Grund: Der Emerald-Hintergrund des body (ADR 0017) scheint
     durch, die Anmeldekarte liegt als Fläche darauf. */
}
.login-view__column {
  display: flex;
  flex-direction: column;
  align-items: center;
}
/* Umschalter dezent in die obere rechte Ecke. */
.theme-toggle {
  position: absolute;
  top: 1rem;
  right: 1rem;
}
</style>
