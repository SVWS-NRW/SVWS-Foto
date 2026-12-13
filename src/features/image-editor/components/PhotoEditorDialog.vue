<script setup lang="ts">
import { ref, toRef } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import Message from 'primevue/message';
import EditorToolbar from './EditorToolbar.vue';
import EditorCropStage from './EditorCropStage.vue';
import EditorAdjustments from './EditorAdjustments.vue';
import EditorPreview from './EditorPreview.vue';
import { usePhotoEditorSession } from '../composables/usePhotoEditorSession';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';

const props = defineProps<{
  visible: boolean;
  blob: Blob | null;
  initialEdit: PhotoEdit | null;
  /** Ziel-Kantenlänge (längere Seite) für die Auflösungs-Warnung. */
  targetSize: number;
}>();
const emit = defineEmits<{
  'update:visible': [value: boolean];
  confirm: [edit: PhotoEdit];
  reset: [];
}>();

const stage = ref<InstanceType<typeof EditorCropStage> | null>(null);
const session = usePhotoEditorSession(
  {
    visible: () => props.visible,
    blob: () => props.blob,
    initialEdit: () => props.initialEdit,
    targetSize: toRef(props, 'targetSize'),
  },
  stage
);
const { editor, preview, onStageChange, onStageReady } = session;
const { isDetecting, autoError, autoHint, framingStyle, run: onAutoCrop } = session.autoCrop;

function onConfirm(): void {
  emit('confirm', session.finish());
  emit('update:visible', false);
}

function onDiscard(): void {
  emit('reset');
  emit('update:visible', false);
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Foto bearbeiten"
    :style="{ width: '76rem', maxWidth: '97vw' }"
    @update:visible="emit('update:visible', $event)"
  >
    <EditorToolbar
      :aspect-ratio="editor.edit.value.aspectRatio"
      :fine-rotation="editor.edit.value.fineRotation"
      :framing-style="framingStyle"
      :can-undo="editor.canUndo.value"
      :can-redo="editor.canRedo.value"
      :is-detecting="isDetecting"
      :output-longer-side="editor.outputLongerSide.value"
      @update:aspect-ratio="editor.setAspect($event)"
      @update:framing-style="framingStyle = $event"
      @rotate="editor.rotateQuarter()"
      @nudge="editor.nudgeFineRotation($event)"
      @straighten="editor.apply({ fineRotation: 0 }, 'fineRotation')"
      @auto-crop="onAutoCrop"
      @undo="editor.undo()"
      @redo="editor.redo()"
    />

    <Message v-if="preview.error.value" severity="error" :closable="false">{{ preview.error.value }}</Message>
    <Message v-if="autoError" severity="error" :closable="false">{{ autoError }}</Message>
    <Message v-if="autoHint" severity="warn" :closable="false">{{ autoHint }}</Message>
    <Message v-if="editor.isBelowTarget.value" severity="warn" :closable="false">
      Der Ausschnitt ist kleiner als die Zielgröße ({{ targetSize }} px) — das Foto wird beim Speichern
      hochskaliert und dadurch unschärfer.
    </Message>

    <div class="body">
      <EditorCropStage
        ref="stage"
        class="pane pane--original"
        label="Original"
        :src="preview.displayUrl.value"
        :aspect-ratio="editor.edit.value.aspectRatio"
        @change="onStageChange"
        @ready="onStageReady"
      />
      <EditorPreview class="pane pane--result" :canvas="preview.previewCanvas.value" label="Ergebnis" />
    </div>

    <EditorAdjustments
      class="controls"
      :edit="editor.edit.value"
      :disabled="preview.isRendering.value"
      @change="(name, value) => editor.setAdjustment(name, value)"
      @reset="editor.resetAdjustments()"
    />

    <template #footer>
      <Button
        label="Bild zurücksetzen"
        icon="pi pi-history"
        severity="secondary"
        text
        :disabled="!editor.isDirty.value"
        @click="editor.resetAll()"
      />
      <Button
        label="Bearbeitung verwerfen"
        icon="pi pi-eraser"
        severity="secondary"
        text
        @click="onDiscard"
      />
      <span class="spacer" />
      <Button label="Abbrechen" severity="secondary" text @click="emit('update:visible', false)" />
      <Button label="Übernehmen" icon="pi pi-check" @click="onConfirm" />
    </template>
  </Dialog>
</template>

<style scoped>
/* Oben nebeneinander Zuschnitt-Rahmen und Ergebnis, darunter über die volle
   Breite die Regler. So bekommt die Vorschau echte Fläche, und die
   Bedienelemente bleiben immer sichtbar — statt in einer schmalen Spalte
   unter die Vorschau zu rutschen. */
.body {
  display: flex;
  gap: 1rem;
  align-items: stretch;
  height: min(58vh, 28rem);
}
.pane {
  min-width: 0;
}
.pane--original {
  flex: 1 1 55%;
}
.pane--result {
  flex: 1 1 45%;
}
.controls {
  margin-top: 0.9rem;
}
.spacer {
  flex: 1;
}
@media (max-width: 70rem) {
  .body {
    flex-direction: column;
    height: auto;
  }
  .pane {
    flex: 1 1 auto;
    min-height: 15rem;
  }
}
</style>
