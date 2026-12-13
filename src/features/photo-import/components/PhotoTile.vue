<script setup lang="ts">
import type { SelectModifiers } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/** Props: reines Anzeige-Objekt, keine Rohdaten aus der API. */
const props = defineProps<{ tile: PhotoTileViewModel; isSelected: boolean; isPulsing?: boolean }>();
const emit = defineEmits<{
  select: [tileId: string, modifiers: SelectModifiers];
  /** Doppelklick — der Aufrufer entscheidet (zuordnen bzw. Zuordnung aufheben). */
  activate: [tileId: string];
  /** Rechtsklick — öffnet das Kontextmenü an dieser Kachel. */
  contextmenu: [tileId: string, event: MouseEvent];
}>();

/** Klick: meldet die Kachel samt gedrückter Zusatztasten. */
function onClick(event: MouseEvent): void {
  emit('select', props.tile.id, { shift: event.shiftKey, toggle: event.ctrlKey || event.metaKey });
}

/** Kachel als Drag-Quelle: transportiert nur die Kachel-ID. */
function onDragStart(event: DragEvent): void {
  event.dataTransfer?.setData('application/x-tile-id', props.tile.id);
}
</script>

<template>
  <figure
    class="photo-tile"
    :class="{
      'photo-tile--selected': isSelected,
      'photo-tile--pulse': isPulsing,
    }"
    :data-assigned-student="tile.assignedPersonId ?? undefined"
    draggable="true"
    @click="onClick"
    @dragstart="onDragStart"
    @dblclick="emit('activate', tile.id)"
    @contextmenu.prevent="emit('contextmenu', tile.id, $event)"
  >
    <div class="thumb">
      <img :src="tile.previewUrl" :alt="tile.displayName" loading="lazy" decoding="async" draggable="false" />
      <!-- Entkoppelt: rotes Minus ersetzt den grünen Haken — dieselbe
           Zeichensprache wie die Zuordnungsmarke in der Schülerliste. -->
      <span
        v-if="tile.markedForDeletion"
        class="decoupled-mark"
        title="Foto wird entkoppelt (beim Übertragen gelöscht)"
      >
        <i class="pi pi-minus" />
      </span>
      <span v-else-if="tile.status === 'assigned'" class="check" aria-hidden="true"
        ><i class="pi pi-check"
      /></span>
      <span v-if="tile.isEdited" class="edited" title="Bearbeitet"><i class="pi pi-pencil" /></span>
    </div>
    <figcaption>
      <span
        class="dot"
        :class="tile.markedForDeletion || tile.status !== 'assigned' ? 'dot--open' : 'dot--assigned'"
      />
      <span class="name">{{ tile.displayName }}</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.photo-tile {
  margin: 0;
  border: 2px solid transparent;
  border-radius: 6px;
  padding: 0.25rem;
  cursor: grab;
  background: var(--surface);
  /* Offscreen-Kacheln nicht rendern/dekodieren -> flüssiges Scrollen. */
  content-visibility: auto;
  contain-intrinsic-size: auto 12rem;
}
/* Grüner Rahmen nur für die aktuell gewählte Kachel. */
.photo-tile--selected {
  border-color: var(--foto-ok);
}
/* Gelb pulsierender Rahmen zeigt die Verknüpfung Foto ↔ Zeile. Der Schatten
   liegt INNEN (inset), damit er auch bei Kacheln am linken Rand nicht vom
   Scroll-Container abgeschnitten wird. */
.photo-tile--pulse {
  animation: tilePulse 0.5s ease-in-out 5;
}
@keyframes tilePulse {
  0%,
  100% {
    box-shadow: inset 0 0 0 0 rgba(250, 204, 21, 0);
  }
  50% {
    box-shadow: inset 0 0 0 4px rgba(250, 204, 21, 0.95);
  }
}
.thumb {
  position: relative;
}
.thumb img {
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: 4px;
  display: block;
}
.check,
.edited,
.decoupled-mark {
  position: absolute;
  top: 0.25rem;
  width: 1.25rem;
  height: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #fff;
  font-size: 0.7rem;
}
.check {
  right: 0.25rem;
  background: var(--foto-ok);
}
.edited {
  left: 0.25rem;
  background: var(--foto-edited);
}
/* Entkoppelt (zum Löschen markiert): roter, durchgestrichener Pfeil an Stelle
   des grünen Hakens (oben rechts). */
.decoupled-mark {
  right: 0.25rem;
  background: var(--foto-danger);
}
.decoupled-mark i {
  position: relative;
}
.decoupled-mark i::after {
  /* diagonale Linie = „durchgestrichen“ */
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 150%;
  height: 2px;
  background: #fff;
  transform: translate(-50%, -50%) rotate(-45deg);
}
figcaption {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  margin-top: 0.25rem;
}
.dot {
  flex: none;
  width: 0.6rem;
  height: 0.6rem;
  aspect-ratio: 1;
  border-radius: 50%;
}
.dot--assigned {
  background: var(--foto-ok);
}
.dot--open {
  background: var(--foto-danger);
}
.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
