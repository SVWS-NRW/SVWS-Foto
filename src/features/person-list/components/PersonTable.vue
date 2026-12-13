<script setup lang="ts">
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import StatusIcon from '@/shared/components/StatusIcon.vue';
import AssignmentMark from '@/shared/components/AssignmentMark.vue';
import ConsentBadge from '@/features/consent/components/ConsentBadge.vue';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { usePersonRowDrop } from '../composables/usePersonRowDrop';
import { usePersonRowMarks } from '../composables/usePersonRowMarks';
import type { PersonRowViewModel } from '../types/person-list.types';

defineProps<{
  rows: readonly PersonRowViewModel[];
  isLoading: boolean;
  selectedRow: PersonRowViewModel | null;
  rowClass: (row: PersonRowViewModel) => string | undefined;
}>();
const emit = defineEmits<{
  select: [row: PersonRowViewModel | null];
  contextmenu: [event: Event, row: PersonRowViewModel];
}>();

const mode = usePersonModeStore();
const { onDragOver, onDragLeave, onDrop } = usePersonRowDrop();
const { assignmentMark, fotoIcon } = usePersonRowMarks();
</script>

<template>
  <div class="drop-zone" @dragover.prevent="onDragOver" @dragleave="onDragLeave" @drop.prevent="onDrop">
    <DataTable
      :value="rows"
      :loading="isLoading"
      data-key="id"
      scrollable
      scroll-height="flex"
      selection-mode="single"
      :selection="selectedRow"
      :meta-key-selection="false"
      context-menu
      :context-menu-selection="selectedRow"
      class="student-table"
      :row-class="rowClass"
      row-hover
      @update:selection="emit('select', $event)"
      @row-contextmenu="emit('contextmenu', $event.originalEvent, $event.data)"
    >
      <!-- Das Kürzel ist im Kollegium der gebräuchlichste Bezeichner und steht
           deshalb vorn; die Klasse ordnet den Namen nach und steht hinten. -->
      <Column v-if="mode.isTeacherMode" field="merkmal" header="Kürzel" sortable style="width: 6rem" />
      <Column field="nachname" header="Nachname" sortable>
        <template #body="{ data }">
          <span :data-person-id="data.id">{{ data.nachname }}</span>
        </template>
      </Column>
      <Column field="vorname" header="Vorname" sortable />
      <Column v-if="!mode.isTeacherMode" field="merkmal" header="Klasse" sortable />
      <Column header="Zuord." style="width: 3.5rem">
        <template #body="{ data }">
          <template v-for="mark in [assignmentMark(data.id)]" :key="mark?.state ?? 'ohne'">
            <AssignmentMark v-if="mark" :state="mark.state" :title="mark.title" />
          </template>
        </template>
      </Column>
      <Column header="Foto" style="width: 3.5rem">
        <template #body="{ data }">
          <StatusIcon v-bind="fotoIcon(data)" />
        </template>
      </Column>
      <Column header="Einw." style="width: 4rem">
        <template #body="{ data }">
          <ConsentBadge :id-person="data.id" />
        </template>
      </Column>
    </DataTable>
  </div>
</template>

<style scoped>
.drop-zone {
  flex: 1;
  min-height: 0;
  display: flex;
}
/* Drop-Ziel UND angeklickte Zeile in derselben Farbe (grün) hervorheben, wie
   der Maus-Hover der Tabelle. PrimeVue rendert die <tr>, daher :deep.

   Die Schriftfarbe gehört dabei zwingend zur Fläche: Die Markierung ist in
   beiden Erscheinungsbildern hell, im Dunkelmodus steht darauf sonst die
   geerbte weiße Schrift — und die ist auf hellgrün nicht zu lesen. */
.drop-zone :deep(tr.is-drop-target > td),
.drop-zone :deep(tr.p-datatable-row-selected > td),
.drop-zone :deep(tr[data-p-selected='true'] > td) {
  background-color: var(--foto-selected-bg);
  color: var(--foto-selected-ink);
}
.student-table {
  flex: 1;
  min-height: 0;
}

/* --- Bestätigung einer Zuordnung -------------------------------------------
   Die frisch verknüpfte Zeile blitzt kurz gelb auf: ein Rahmen um die ganze
   Zeile plus zarte Tönung. `outline` statt `border`, weil ein Rahmen an der
   Zelle die Spaltenbreiten verschieben würde; der negative Versatz zieht ihn
   nach innen, damit er auch am Rand des Scroll-Containers nicht abgeschnitten
   wird. Die Tönung liegt auf den Zellen, denn dort sitzt die Zeilenfläche. */
.drop-zone :deep(tr.student-row--pulse) {
  outline: 2px solid transparent;
  outline-offset: -2px;
  animation: rowPulseFrame 0.6s ease-in-out 4;
}
.drop-zone :deep(tr.student-row--pulse > td) {
  animation: rowPulseTint 0.6s ease-in-out 4;
}
@keyframes rowPulseFrame {
  0%,
  100% {
    outline-color: transparent;
  }
  50% {
    outline-color: var(--foto-link);
  }
}
@keyframes rowPulseTint {
  0%,
  100% {
    background-color: transparent;
  }
  50% {
    background-color: color-mix(in srgb, var(--foto-link) 28%, transparent);
  }
}
</style>
