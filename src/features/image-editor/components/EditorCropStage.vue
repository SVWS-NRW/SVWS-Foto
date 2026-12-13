<script setup lang="ts">
import { ref, type ComponentPublicInstance } from 'vue';
import { Cropper } from 'vue-advanced-cropper';
import 'vue-advanced-cropper/dist/style.css';
import type { CropRect } from '@/shared/types/photo-edit.types';

/**
 * Der Zuschnitt-Rahmen: verschieben, in der Größe ändern, Seitenverhältnis
 * halten, innerhalb der Bildgrenzen bleiben. Das leistet `vue-advanced-cropper`
 * bereits vollständig — die Komponente kapselt es nur und übersetzt an einer
 * Stelle zwischen dessen Koordinaten und {@link CropRect}.
 *
 * Hier wird **nichts** von der Bearbeitung angezeigt: Der Rahmen dient dem
 * Wählen des Ausschnitts und zeigt das Bild deshalb unverändert. Wie das
 * Ergebnis aussieht, steht in der Ergebnis-Vorschau — an genau einer Stelle,
 * damit es keine zwei „Wahrheiten“ gibt.
 */
defineProps<{
  /** Quelle: das bereits grob gedrehte Bild. */
  src: string | null;
  aspectRatio: number;
  /** Beschriftung über der Karte — Gegenstück zur Ergebnis-Vorschau. */
  label: string;
}>();
const emit = defineEmits<{ change: [crop: CropRect]; ready: [] }>();

/** Minimales Interface auf die genutzten Cropper-Methoden. */
interface CropperInstance {
  getResult(): { coordinates: CropRect | null };
  setCoordinates(coordinates: CropRect): void;
}

const cropperRef = ref<ComponentPublicInstance | null>(null);

function instance(): CropperInstance | null {
  return cropperRef.value as unknown as CropperInstance | null;
}

function onChange(result: { coordinates: CropRect | null }): void {
  if (result.coordinates !== null) {
    emit('change', result.coordinates);
  }
}

defineExpose({
  /** Setzt den Rahmen von außen (Auto-Zuschnitt, Rückgängig). */
  setCoordinates(crop: CropRect): void {
    instance()?.setCoordinates(crop);
  },
  /** Der aktuell aufgezogene Ausschnitt. */
  currentCrop(): CropRect | null {
    return instance()?.getResult().coordinates ?? null;
  },
});
</script>

<template>
  <div class="pane">
    <span class="caption">{{ label }}</span>
    <div class="stage">
      <Cropper
        v-if="src"
        ref="cropperRef"
        class="cropper"
        :src="src"
        :stencil-props="{ aspectRatio }"
        image-restriction="fit-area"
        @change="onChange"
        @ready="emit('ready')"
      />
    </div>
  </div>
</template>

<style scoped>
/* Gleicher Aufbau wie die Ergebnis-Karte: Überschrift, darunter die Fläche.
   Beide Karten sitzen in einer Zeile gleicher Höhe. */
.pane {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
}
.caption {
  font-size: 0.85rem;
  color: var(--foto-muted);
}
.stage {
  flex: 1 1 auto;
  min-height: 0;
  background: var(--foto-stage);
  border: 1px solid var(--app-border);
  border-radius: 6px;
  overflow: hidden;
}
.cropper {
  height: 100%;
}
</style>
