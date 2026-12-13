<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import Button from 'primevue/button';
import Select from 'primevue/select';
import SelectButton from 'primevue/selectbutton';
import Message from 'primevue/message';
import CaptureFrameOverlay from './CaptureFrameOverlay.vue';
import { useWebcamCapture } from '../composables/useWebcamCapture';
import { useWebcamSaving } from '../composables/useWebcamSaving';
import type { CaptureFrame } from '../types/webcam.types';
import { WEBCAM_DRAG_TYPE } from '@/stores/photo-staging.store';

const video = ref<HTMLVideoElement | null>(null);
const capture = useWebcamCapture();
const {
  devices,
  activeDeviceId,
  stream,
  frame,
  aspectRatio,
  videoSize,
  capturedPreview,
  isSaving,
  errorMessage,
  start,
  rotate,
  setVideoSize,
  setAspectRatio,
} = capture;
const { save: onSave } = useWebcamSaving(capture);

// Auswählbare Seitenverhältnisse des Aufnahmerahmens (Breite/Höhe).
const ASPECT_OPTIONS: { label: string; value: number }[] = [
  { label: 'Hochformat 3:4', value: 3 / 4 },
  { label: 'Querformat 4:3', value: 4 / 3 },
  { label: 'Quadrat 1:1', value: 1 },
];

onMounted(() => start());

/** Übernimmt die native Videogröße, sobald die Metadaten geladen sind. */
function onVideoMeta(): void {
  if (video.value) {
    setVideoSize({ width: video.value.videoWidth, height: video.value.videoHeight });
  }
}

/** Übernimmt den im Overlay verschobenen/skalierten Rahmen. */
function onFrameChange(next: CaptureFrame): void {
  frame.value = next;
}

// Verbindet den MediaStream mit dem <video>-Element, sobald einer vorliegt.
watch([stream, video], ([mediaStream, element]) => {
  if (element && mediaStream) {
    element.srcObject = mediaStream;
    void element.play();
  }
});

function onCapture(): void {
  if (video.value) {
    capture.capture(video.value);
  }
}

/**
 * Das Standbild lässt sich auf eine Schülerzeile ziehen.
 *
 * Gezogen wird der **Rahmen**, nicht das `<img>`: `theme.css` setzt global
 * `-webkit-user-drag: none` auf Bilder (damit sie sich nicht als Datei aus dem
 * Fenster ziehen lassen), und das schlägt das `draggable`-Attribut. Die
 * Foto-Kacheln lösen es genauso.
 */
function onDragStart(event: DragEvent): void {
  event.dataTransfer?.setData(WEBCAM_DRAG_TYPE, 'standbild');
}
</script>

<template>
  <div class="webcam">
    <div class="controls">
      <Select
        :model-value="activeDeviceId"
        :options="devices"
        option-label="label"
        option-value="deviceId"
        placeholder="Kamera"
        @update:model-value="start($event)"
      />
      <Button label="Aufnehmen" icon="pi pi-camera" @click="onCapture" />
      <Button label="Drehen" icon="pi pi-replay" severity="secondary" @click="rotate" />
      <Button
        label="Speichern"
        icon="pi pi-save"
        :disabled="!capturedPreview"
        :loading="isSaving"
        @click="onSave"
      />
      <SelectButton
        :model-value="aspectRatio"
        :options="ASPECT_OPTIONS"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        aria-label="Seitenverhältnis des Aufnahmerahmens"
        @update:model-value="setAspectRatio"
      />
    </div>

    <Message v-if="errorMessage" severity="error" :closable="false">{{ errorMessage }}</Message>

    <div class="stage">
      <div class="live">
        <video ref="video" muted playsinline @loadedmetadata="onVideoMeta" />
        <CaptureFrameOverlay
          :frame="frame"
          :video="videoSize"
          :aspect-ratio="aspectRatio"
          @update:frame="onFrameChange"
        />
      </div>
      <figure
        v-if="capturedPreview"
        class="shot"
        draggable="true"
        title="Auf eine Schülerzeile ziehen, um das Foto zuzuordnen"
        @dragstart="onDragStart"
      >
        <img :src="capturedPreview" alt="Aufgenommenes Standbild" draggable="false" />
        <figcaption>Auf eine Schülerzeile ziehen oder „Speichern“</figcaption>
      </figure>
    </div>
  </div>
</template>

<style scoped>
.webcam {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  min-height: 0;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.stage {
  display: flex;
  gap: 1rem;
  flex: 1;
  min-height: 0;
}
.live {
  position: relative;
  flex: 1;
  background: #000;
  border-radius: 6px;
  overflow: hidden;
}
.live video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.shot {
  margin: 0;
  width: 12rem;
  align-self: flex-start;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.shot {
  cursor: grab;
}
.shot:active {
  cursor: grabbing;
}
.shot img {
  width: 100%;
  object-fit: contain;
  border-radius: 6px;
  pointer-events: none;
}
.shot figcaption {
  font-size: 0.75rem;
  line-height: 1.25;
  color: var(--foto-muted);
}
</style>
