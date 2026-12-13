<script setup lang="ts">
import ProgressSpinner from 'primevue/progressspinner';
import GenderSilhouette from './GenderSilhouette.vue';

/**
 * Rahmen für ein Foto: zeigt das Bild, währenddessen einen Spinner und —
 * wenn kein Foto vorliegt — eine Geschlechts-Silhouette als Platzhalter.
 */
defineProps<{
  label: string;
  src: string | null;
  geschlecht?: string | undefined;
  isLoading?: boolean;
}>();
</script>

<template>
  <figure class="photo-frame">
    <figcaption>{{ label }}</figcaption>
    <div class="body">
      <ProgressSpinner v-if="isLoading && !src" style="width: 2rem; height: 2rem" />
      <img v-else-if="src" :src="src" :alt="label" />
      <GenderSilhouette v-else :geschlecht="geschlecht" />
    </div>
  </figure>
</template>

<style scoped>
.photo-frame {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
  /* Füllt die Grid-Zelle -> bündig mit der Filterspalte. */
  height: 100%;
}
figcaption {
  font-size: 0.75rem;
  color: var(--foto-muted);
}
.body {
  position: relative;
  flex: 1;
  min-height: 6rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--app-border);
  border-radius: 6px;
  overflow: hidden;
  background: var(--surface);
}
/* Absolut positioniert -> verändert nie die Boxgröße. `contain` zeigt das
   Foto vollständig, in die Höhe der Box eingepasst (nichts abgeschnitten). */
.body img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
