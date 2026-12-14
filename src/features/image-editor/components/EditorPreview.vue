<script setup lang="ts">
import { ref, watch } from 'vue';

/**
 * Zeigt das vom Renderer gelieferte Canvas an.
 *
 * Bewusst ohne jede Bildverarbeitung: die Komponente hängt das fertige
 * Canvas-Element nur in den DOM. Dadurch braucht die Vorschau weder JPEG noch
 * Objekt-URL und bleibt bei jedem Reglerschritt kostenlos.
 */
const props = defineProps<{
  canvas: HTMLCanvasElement | null;
  /** Beschriftung über der Vorschau. */
  label: string;
}>();

const host = ref<HTMLDivElement | null>(null);

watch(
  [host, (): HTMLCanvasElement | null => props.canvas],
  ([element, canvas]) => {
    if (element === null) {
      return;
    }
    element.replaceChildren(...(canvas === null ? [] : [canvas]));
  },
  { immediate: true, flush: 'post' }
);
</script>

<template>
  <div class="preview">
    <span class="caption">{{ label }}</span>
    <div ref="host" class="canvas-host" />
  </div>
</template>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
}
.caption {
  font-size: 0.85rem;
  color: var(--foto-muted);
}
.canvas-host {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;
  background: var(--surface);
  border: 1px solid var(--app-border);
  border-radius: 6px;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
.canvas-host :deep(canvas) {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  border-radius: 4px;
}
</style>
