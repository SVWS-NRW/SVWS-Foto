<script setup lang="ts">
import { ref, toRef, onMounted, onBeforeUnmount } from 'vue';
import type { CaptureFrame, Size } from '../types/webcam.types';
import { useCaptureFrame, type FrameCorner } from '../composables/useCaptureFrame';

const props = defineProps<{ frame: CaptureFrame; video: Size; aspectRatio: number }>();
const emit = defineEmits<{ 'update:frame': [frame: CaptureFrame] }>();

const root = ref<HTMLElement | null>(null);
// Größe der Anzeigefläche — Grundlage der Video<->Anzeige-Umrechnung.
const containerSize = ref<Size>({ width: 0, height: 0 });

const { displayRect, beginMove, beginResize } = useCaptureFrame(
  toRef(props, 'frame'),
  toRef(props, 'video'),
  containerSize,
  toRef(props, 'aspectRatio'),
  (next) => emit('update:frame', next)
);

// Container-Größe live verfolgen (Fenster/Splitter ändern sie).
let observer: ResizeObserver | null = null;
function measure(): void {
  if (root.value) {
    containerSize.value = { width: root.value.clientWidth, height: root.value.clientHeight };
  }
}
onMounted(() => {
  measure();
  observer = new ResizeObserver(measure);
  if (root.value) {
    observer.observe(root.value);
  }
});
onBeforeUnmount(() => observer?.disconnect());

const CORNERS: readonly FrameCorner[] = ['nw', 'ne', 'sw', 'se'];
</script>

<template>
  <div ref="root" class="overlay">
    <div
      class="frame"
      :style="{
        left: `${displayRect.left}px`,
        top: `${displayRect.top}px`,
        width: `${displayRect.width}px`,
        height: `${displayRect.height}px`,
      }"
      title="Ziehen zum Verschieben, an den Ecken zum Skalieren"
      @pointerdown="beginMove"
    >
      <span
        v-for="corner in CORNERS"
        :key="corner"
        class="handle"
        :class="`handle--${corner}`"
        @pointerdown.stop="beginResize(corner, $event)"
      />
    </div>
  </div>
</template>

<style scoped>
/* Volle Live-Fläche als Ebene; nur der Rahmen selbst fängt Zeiger ab. */
.overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.frame {
  position: absolute;
  border: 2px dashed var(--accent);
  /* Abdunkeln außerhalb des Rahmens (wie zuvor). */
  box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.35);
  pointer-events: auto;
  cursor: move;
  touch-action: none;
}
.handle {
  position: absolute;
  width: 14px;
  height: 14px;
  background: var(--accent);
  border: 2px solid #fff;
  border-radius: 3px;
  pointer-events: auto;
  touch-action: none;
}
/* Ecken (leicht nach außen versetzt, damit sie gut greifbar sind). */
.handle--nw {
  left: -8px;
  top: -8px;
  cursor: nwse-resize;
}
.handle--ne {
  right: -8px;
  top: -8px;
  cursor: nesw-resize;
}
.handle--sw {
  left: -8px;
  bottom: -8px;
  cursor: nesw-resize;
}
.handle--se {
  right: -8px;
  bottom: -8px;
  cursor: nwse-resize;
}
</style>
