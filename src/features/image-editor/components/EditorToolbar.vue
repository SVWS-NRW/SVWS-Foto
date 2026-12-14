<script setup lang="ts">
import Button from 'primevue/button';
import SelectButton from 'primevue/selectbutton';
import { ASPECT_PRESETS } from '../types/editor.types';
import type { FramingStyle } from '@/features/auto-crop/types/auto-crop.types';

/**
 * Werkzeugleiste des Editors: Seitenverhältnis, grobe Drehung, Feinrotation,
 * Auto-Zuschnitt und Historie.
 *
 * Rein darstellend — jeder Klick wird nach oben gemeldet, der Zustand liegt in
 * der `PhotoEdit`.
 */
defineProps<{
  aspectRatio: number;
  fineRotation: number;
  framingStyle: FramingStyle;
  canUndo: boolean;
  canRedo: boolean;
  isDetecting: boolean;
  outputLongerSide: number;
}>();
const emit = defineEmits<{
  'update:aspectRatio': [value: number];
  'update:framingStyle': [value: FramingStyle];
  rotate: [];
  nudge: [delta: number];
  straighten: [];
  autoCrop: [];
  undo: [];
  redo: [];
}>();

const aspectOptions = ASPECT_PRESETS.map((preset) => ({ label: preset.label, value: preset.value }));
const framingOptions: { label: string; value: FramingStyle }[] = [
  { label: 'Eng', value: 'passport' },
  { label: 'Locker', value: 'portrait' },
];
/** Feinrotation in Grad je Schaltfläche — Geraderücken, kein freies Drehen. */
const nudges = [-5, -1, 1, 5];
</script>

<template>
  <div class="toolbar">
    <SelectButton
      :model-value="aspectRatio"
      :options="aspectOptions"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      aria-label="Seitenverhältnis"
      @update:model-value="emit('update:aspectRatio', $event)"
    />
    <Button icon="pi pi-replay" label="Drehen" severity="secondary" @click="emit('rotate')" />

    <span class="divider" />

    <span class="group" role="group" aria-label="Bild gerade rücken">
      <Button
        v-for="delta in nudges"
        :key="delta"
        :label="`${delta > 0 ? '+' : ''}${delta}°`"
        severity="secondary"
        text
        size="small"
        @click="emit('nudge', delta)"
      />
      <button type="button" class="angle" title="Feinrotation zurücksetzen" @click="emit('straighten')">
        {{ fineRotation }}°
      </button>
    </span>

    <span class="divider" />

    <SelectButton
      :model-value="framingStyle"
      :options="framingOptions"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      aria-label="Rahmen-Stil des Auto-Zuschnitts"
      @update:model-value="emit('update:framingStyle', $event)"
    />
    <Button icon="pi pi-user" label="Auto-Zuschnitt" :loading="isDetecting" @click="emit('autoCrop')" />

    <span class="spacer" />

    <Button
      icon="pi pi-undo"
      severity="secondary"
      text
      aria-label="Rückgängig"
      title="Rückgängig"
      :disabled="!canUndo"
      @click="emit('undo')"
    />
    <Button
      icon="pi pi-refresh"
      severity="secondary"
      text
      aria-label="Wiederherstellen"
      title="Wiederherstellen"
      :disabled="!canRedo"
      @click="emit('redo')"
    />
    <span class="resolution">Ausschnitt: {{ outputLongerSide }} px</span>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}
.group {
  display: flex;
  align-items: center;
  gap: 0.1rem;
}
.angle {
  min-width: 3rem;
  padding: 0.2rem 0.4rem;
  border: 1px solid var(--app-border);
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font-variant-numeric: tabular-nums;
  font-size: 0.8rem;
  cursor: pointer;
}
.spacer {
  flex: 1;
}
.divider {
  width: 1px;
  align-self: stretch;
  background: var(--app-border);
  margin: 0 0.25rem;
}
.resolution {
  font-size: 0.85rem;
  color: var(--foto-muted);
}
</style>
