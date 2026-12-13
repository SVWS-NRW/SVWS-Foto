<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ErrorPresentation } from '@/shared/services/error-presentation.service';

/**
 * Fehlermeldung des Anmeldedialogs: sichtbar bleibt eine Kurzfassung, der
 * Volltext (URL, Ursache, Abhilfe) steht hinter einem Aufklapper.
 *
 * Warum nicht alles zeigen? Die Meldungen des SVWS-Zugriffs sind bewusst
 * ausführlich; als Fließtext füllen sie den halben Dialog und wiegen optisch
 * schwerer als der Anmelde-Schalter. Aufgeklappt geht trotzdem nichts
 * verloren — und der Volltext bleibt markierbar, damit man ihn weitergeben
 * kann.
 */
const props = defineProps<{ error: ErrorPresentation }>();

const showDetails = ref(false);

// Eine neue Meldung startet wieder zugeklappt — sonst stünde der Volltext des
// alten Fehlers unter der Kurzfassung des neuen.
watch(
  () => props.error,
  () => (showDetails.value = false)
);

const detailsLabel = computed(() => (showDetails.value ? 'Details ausblenden' : 'Details anzeigen'));
</script>

<template>
  <div class="login-error" role="alert">
    <i class="pi pi-exclamation-circle login-error__icon" aria-hidden="true" />
    <div class="login-error__text">
      <p class="login-error__headline">{{ error.headline }}</p>
      <button
        v-if="error.details"
        type="button"
        class="login-error__toggle"
        :aria-expanded="showDetails"
        @click="showDetails = !showDetails"
      >
        <i :class="showDetails ? 'pi pi-chevron-down' : 'pi pi-chevron-right'" aria-hidden="true" />
        {{ detailsLabel }}
      </button>
      <p v-if="showDetails && error.details" class="login-error__details">{{ error.details }}</p>
    </div>
  </div>
</template>

<style scoped>
/* Kurzfassung fett in der Fehlerfarbe, Volltext gedämpft — der rote Block
   bleibt dadurch eine Zeile hoch und der Dialog springt nicht. */
.login-error {
  display: flex;
  gap: 0.5rem;
  padding: 0.6rem 0.7rem;
  border: 1px solid color-mix(in srgb, var(--foto-danger) 35%, transparent);
  border-radius: var(--p-border-radius-md, 4px);
  background: color-mix(in srgb, var(--foto-danger) 8%, transparent);
  font-size: 0.85rem;
}
.login-error__icon {
  color: var(--foto-danger);
  font-size: 0.95rem;
  line-height: 1.35;
  flex: none;
}
.login-error__text {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}
.login-error__headline {
  margin: 0;
  font-weight: 600;
  color: var(--foto-danger);
}
/* Bewusst ein schlichter Textknopf statt eines PrimeVue-Buttons — ein voller
   Button neben dem Anmelde-Schalter zöge zu viel Aufmerksamkeit. */
.login-error__toggle {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  align-self: flex-start;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: var(--foto-muted);
  cursor: pointer;
}
.login-error__toggle:hover,
.login-error__toggle:focus-visible {
  color: var(--app-ink);
}
.login-error__toggle .pi {
  font-size: 0.7rem;
}
.login-error__details {
  margin: 0;
  color: var(--foto-muted);
  /* Lange URLs dürfen die Karte nicht breiter machen. */
  overflow-wrap: anywhere;
  /* Der Volltext ist der Beleg, den man kopieren und weitergeben will. */
  -webkit-user-select: text;
  user-select: text;
  cursor: auto;
}
</style>
