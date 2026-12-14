<script setup lang="ts">
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import Message from 'primevue/message';
import ProgressStripe from '@/shared/components/ProgressStripe.vue';
import { useBatchResize } from '../composables/useBatchResize';

const props = defineProps<{ visible: boolean; targetSize: number }>();
const emit = defineEmits<{ 'update:visible': [value: boolean] }>();

const {
  sourceFolder,
  targetFolder,
  konflikte,
  count,
  progress,
  isRunning,
  result,
  chooseFolder,
  run,
  reset,
} = useBatchResize();

/** Beim Schließen die Auswahl verwerfen. */
function onVisible(value: boolean): void {
  if (!value) {
    reset();
  }
  emit('update:visible', value);
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Fotos verkleinern (Stapelverarbeitung)"
    :style="{ width: '30rem' }"
    @update:visible="onVisible"
  >
    <div class="resize">
      <div class="row">
        <Button
          label="Quellordner…"
          icon="pi pi-folder"
          severity="secondary"
          @click="chooseFolder('source')"
        />
        <span class="path">{{ sourceFolder ?? 'nicht gewählt' }}</span>
      </div>
      <div class="row">
        <Button
          label="Zielordner…"
          icon="pi pi-folder"
          severity="secondary"
          @click="chooseFolder('target')"
        />
        <span class="path">{{ targetFolder ?? 'nicht gewählt' }}</span>
      </div>

      <Message severity="secondary" :closable="false">
        {{ count }} Bilddatei(en) werden auf {{ targetSize }} px (längere Seite) verkleinert.
      </Message>
      <Message v-if="konflikte.length > 0" severity="warn" :closable="false">
        {{ konflikte.length }} Datei(en) im Zielordner werden überschrieben.
      </Message>
      <ProgressStripe v-if="isRunning" :value="progress * 100" />
      <Message v-if="result" severity="success" :closable="false">
        {{ result.resized }} verkleinert, {{ result.errors.size }} übersprungen.
      </Message>
    </div>
    <template #footer>
      <Button label="Schließen" severity="secondary" text @click="onVisible(false)" />
      <Button
        label="Verkleinern"
        icon="pi pi-images"
        :disabled="sourceFolder === null || targetFolder === null || isRunning"
        :loading="isRunning"
        @click="run(props.targetSize)"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.resize {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.path {
  font-size: 0.8rem;
  color: var(--foto-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
