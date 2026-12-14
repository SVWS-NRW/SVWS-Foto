<script setup lang="ts">
import Slider from 'primevue/slider';
import Button from 'primevue/button';
import {
  ADJUSTMENT_MAX,
  ADJUSTMENT_MIN,
  type PhotoAdjustments,
  type PhotoEdit,
} from '@/shared/types/photo-edit.types';

/**
 * Die Regler der Bildkorrektur.
 *
 * Rein darstellend: die Komponente rechnet **nichts** um, sie meldet den
 * Reglerwert im gemeinsamen Bereich {@link ADJUSTMENT_MIN}..{@link ADJUSTMENT_MAX}
 * nach oben. Die Übersetzung in Filter- oder Pixelwerte liegt allein im
 * Renderer.
 */
defineProps<{ edit: PhotoEdit; disabled: boolean }>();
const emit = defineEmits<{
  change: [name: keyof PhotoAdjustments, value: number];
  reset: [];
}>();

/** Beschriftung und Bedeutung der Regler — 0 ist überall „unverändert“. */
const controls: readonly { key: keyof PhotoAdjustments; label: string; hint: string }[] = [
  { key: 'brightness', label: 'Helligkeit', hint: 'dunkler / heller' },
  { key: 'contrast', label: 'Kontrast', hint: 'flauer / kräftiger' },
  { key: 'saturation', label: 'Sättigung', hint: 'entsättigt / gesättigt' },
  { key: 'temperature', label: 'Farbtemperatur', hint: 'kühler / wärmer' },
];

/** Der Slider liefert je nach Modus eine Zahl oder einen Bereich. */
function onSlide(name: keyof PhotoAdjustments, value: number | number[]): void {
  emit('change', name, Array.isArray(value) ? (value[0] ?? 0) : value);
}
</script>

<template>
  <div class="adjustments">
    <div class="head">
      <Button
        icon="pi pi-times-circle"
        label="Korrekturen zurücksetzen"
        severity="secondary"
        size="small"
        text
        :disabled="disabled"
        @click="emit('reset')"
      />
    </div>

    <div v-for="control in controls" :key="control.key" class="control">
      <label :for="`adjust-${control.key}`">
        {{ control.label }}
        <span class="hint">{{ control.hint }}</span>
      </label>
      <div class="row">
        <Slider
          :id="`adjust-${control.key}`"
          class="slider"
          :model-value="edit[control.key]"
          :min="ADJUSTMENT_MIN"
          :max="ADJUSTMENT_MAX"
          :disabled="disabled"
          @update:model-value="onSlide(control.key, $event)"
        />
        <span class="value">{{ edit[control.key] }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Über die volle Dialogbreite, zweispaltig — vier Regler passen so in zwei
   Zeilen und brauchen kaum Höhe. */
.adjustments {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem 2rem;
  align-items: start;
  min-width: 0;
}
.head {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
@media (max-width: 48rem) {
  .adjustments {
    grid-template-columns: 1fr;
  }
}
.control label {
  display: flex;
  gap: 0.4rem;
  align-items: baseline;
  font-size: 0.85rem;
  margin-bottom: 0.3rem;
}
.hint {
  font-size: 0.75rem;
  color: var(--foto-muted);
}
.row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.slider {
  flex: 1;
}
.value {
  min-width: 2.5rem;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 0.85rem;
  color: var(--foto-muted);
}
</style>
