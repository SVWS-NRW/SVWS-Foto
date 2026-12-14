<script setup lang="ts">
import Button from 'primevue/button';
import AppLogo from '@/shared/components/AppLogo.vue';
import PersonModeSwitch from '@/features/person-list/components/PersonModeSwitch.vue';
import { useTheme } from '@/shared/composables/useTheme';

const emit = defineEmits<{ 'open-settings': []; 'open-about': []; logout: [] }>();

const { isDark, toggle: toggleTheme } = useTheme();
</script>

<template>
  <!-- Werkzeugleiste unter der Fenster-Titelleiste: links Logo und
       Produktname, rechts Personenkreis und Werkzeuge. -->
  <header class="toolbar">
    <div class="brand">
      <AppLogo />
      <div class="brand-text">
        <strong class="brand-name">SVWS Foto</strong>
      </div>
    </div>

    <span class="spacer" />

    <!-- Der Umschalter des Personenkreises steht vor den Werkzeugen, weil er
         bestimmt, worauf sich alles Übrige bezieht. -->
    <PersonModeSwitch />
    <span class="trenner" />

    <Button
      v-tooltip.bottom="isDark ? 'Helles Design' : 'Dunkles Design'"
      :icon="isDark ? 'pi pi-sun' : 'pi pi-moon'"
      text
      severity="secondary"
      :aria-label="isDark ? 'Helles Design' : 'Dunkles Design'"
      @click="toggleTheme"
    />
    <Button
      icon="pi pi-cog"
      text
      severity="secondary"
      aria-label="Einstellungen"
      @click="emit('open-settings')"
    />
    <Button
      icon="pi pi-info-circle"
      text
      severity="secondary"
      aria-label="Über diese Software"
      @click="emit('open-about')"
    />
    <Button icon="pi pi-sign-out" text severity="secondary" aria-label="Abmelden" @click="emit('logout')" />
  </header>
</template>

<style scoped>
/* Getönte Fläche mit feiner Unterkante: liest sich als Werkzeugleiste einer
   Desktop-Anwendung, nicht als Website-Kopf. Kompakte Höhe, dicht gesetzte
   Schaltflächen. */
.toolbar {
  display: flex;
  align-items: center;
  gap: 0.15rem;
  padding: 0.2rem 0.4rem;
  min-height: 2.4rem;
  background: var(--foto-chrome-bg);
  border-bottom: 1px solid var(--foto-chrome-border);
  cursor: default;
}
.spacer {
  flex: 1;
  align-self: stretch;
}
/* Feine Trennlinie zwischen Personenkreis und den Werkzeug-Schaltflächen. */
.trenner {
  width: 1px;
  align-self: stretch;
  margin: 0.35rem 0.4rem;
  background: var(--foto-chrome-border);
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0 0.4rem;
}
.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}
.brand-name {
  font-size: 0.9rem;
}
</style>
