<script setup lang="ts">
import { computed, ref } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import Message from 'primevue/message';
import Checkbox from 'primevue/checkbox';
import SelectButton from 'primevue/selectbutton';
import ProgressStripe from '@/shared/components/ProgressStripe.vue';
import type { FramingStyle } from '@/features/auto-crop/types/auto-crop.types';
import type { PhotoBatchOptions, PhotoBatchResult } from '../types/photo-import.types';

/**
 * Stapelverarbeitung der geladenen Fotos: Ausschnitt und/oder Bildkorrekturen
 * automatisch bestimmen. Beides ist einzeln wählbar; gemeinsam laufen sie in
 * einem Durchgang je Foto.
 */
const props = defineProps<{
  visible: boolean;
  /** Anzahl Fotos, auf die der Lauf wirkt (bei Auswahl nur die markierten). */
  count: number;
  /** `true`, wenn nur die markierten Fotos verarbeitet werden. */
  markedOnly: boolean;
  isRunning: boolean;
  /** Fortschritt 0..1. */
  progress: number;
  result: PhotoBatchResult | null;
}>();
const emit = defineEmits<{
  'update:visible': [value: boolean];
  run: [options: Omit<PhotoBatchOptions, 'tileIds'>];
}>();

const upright = ref(false);
const crop = ref(true);
const style = ref<FramingStyle>('passport');
const styleOptions: { label: string; value: FramingStyle }[] = [
  { label: 'Eng', value: 'passport' },
  { label: 'Locker', value: 'portrait' },
];

const isNothingSelected = computed(() => !upright.value && !crop.value);
const canStart = computed(() => props.count > 0 && !props.isRunning && !isNothingSelected.value);
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Stapelverarbeitung"
    :style="{ width: '34rem' }"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="batch">
      <Message severity="secondary" :closable="false">
        Wirkt auf {{ markedOnly ? `die ${count} markierten` : `alle ${count} geladenen` }} Foto(s). Alles
        bleibt nicht-destruktiv und lässt sich im Editor nachträglich ändern.
      </Message>

      <div class="option">
        <Checkbox v-model="upright" input-id="batch-upright" binary :disabled="isRunning" />
        <label for="batch-upright">
          <b>Querformat aufrichten</b>
          <span class="hint"
            >Quer liegende Fotos ins Hochformat drehen. Die Richtung wird am erkannten Gesicht bestimmt; lässt
            sie sich nicht bestimmen, bleibt das Foto liegen.</span
          >
        </label>
      </div>

      <div class="option">
        <Checkbox v-model="crop" input-id="batch-crop" binary :disabled="isRunning" />
        <label for="batch-crop">
          <b>Ausschnitt automatisch setzen</b>
          <span class="hint"
            >Gesicht erkennen und den Rahmen darum legen. Fotos ohne erkennbares Gesicht bleiben
            unverändert.</span
          >
        </label>
      </div>

      <div class="row indent" :class="{ inaktiv: !crop }">
        <span class="label">Rahmen:</span>
        <SelectButton
          v-model="style"
          :options="styleOptions"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          :disabled="isRunning || !crop"
        />
      </div>

      <Message v-if="isNothingSelected" severity="warn" :closable="false">
        Bitte mindestens einen Schritt auswählen.
      </Message>

      <ProgressStripe v-if="isRunning" :value="progress * 100" />
      <Message v-if="result" severity="success" :closable="false">
        {{ result.uprighted }} aufgerichtet · {{ result.uprightUnknown }} Richtung unklar ·
        {{ result.cropped }} zugeschnitten · {{ result.withoutFace }} ohne Gesicht ·
        {{ result.errors.size }} Fehler
      </Message>
    </div>

    <template #footer>
      <Button label="Schließen" severity="secondary" text @click="emit('update:visible', false)" />
      <Button
        label="Starten"
        icon="pi pi-sparkles"
        :disabled="!canStart"
        :loading="isRunning"
        @click="emit('run', { upright, crop, style })"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.batch {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.option {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
}
.option label {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  cursor: pointer;
}
.hint {
  font-size: 0.8rem;
  color: var(--foto-muted);
}
.row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.indent {
  margin-left: 1.9rem;
}
.inaktiv {
  opacity: 0.5;
}
.label {
  font-size: 0.9rem;
  color: var(--foto-muted);
}
</style>
