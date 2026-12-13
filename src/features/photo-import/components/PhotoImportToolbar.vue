<script setup lang="ts">
import { computed } from 'vue';
import Button from 'primevue/button';
import SelectButton from 'primevue/selectbutton';
import ToggleButton from 'primevue/togglebutton';
import PhotoModeSelector from './PhotoModeSelector.vue';
import SaveAllButton from './SaveAllButton.vue';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import type { PhotoImportMode, PhotoWorkflowMode } from '../types/photo-import.types';

const props = defineProps<{
  workflowMode: PhotoWorkflowMode;
  mode: PhotoImportMode;
  isEdit: boolean;
  isWebcam: boolean;
  isBusy: boolean;
  hasFolder: boolean;
  editedCount: number;
  pendingEditCount: number;
  listWithFoto: number;
}>();
const emit = defineEmits<{
  'workflow-change': [next: PhotoWorkflowMode | null];
  'mode-change': [next: PhotoImportMode];
  'open-folder': [];
  'unassign-all': [];
  'open-batch': [];
  'open-resize': [];
  'load-photos': [];
  'decouple-all': [];
  reset: [];
  save: [];
}>();

const staging = usePhotoStagingStore();

const WORKFLOW_OPTIONS: { label: string; value: PhotoWorkflowMode }[] = [
  { label: 'Importieren', value: 'import' },
  { label: 'Bearbeiten', value: 'edit' },
];

/** Eine Schaltfläche der Werkzeugleiste. */
interface Tool {
  readonly label: string;
  readonly icon: string;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly onClick: () => void;
}

const noPhotos = computed(() => staging.tiles.length === 0);
const autoBearbeitung = computed<Tool>(() => ({
  label: 'Auto-Bearbeitung',
  icon: 'pi pi-sparkles',
  disabled: noPhotos.value,
  onClick: (): void => emit('open-batch'),
}));
/** Import-Modus: Ordner + Werkzeuge. */
const importTools = computed<Tool[]>(() => [
  {
    label: 'Ordner…',
    icon: 'pi pi-folder-open',
    loading: props.isBusy,
    onClick: (): void => emit('open-folder'),
  },
  {
    label: 'Alle aufheben',
    icon: 'pi pi-eraser',
    disabled: staging.assignedCount === 0,
    onClick: (): void => emit('unassign-all'),
  },
  autoBearbeitung.value,
  { label: 'Verkleinern', icon: 'pi pi-images', onClick: (): void => emit('open-resize') },
]);
/** Bearbeiten-Modus: laden, zuschneiden, entkoppeln (Verkleinern entfällt hier). */
const editTools = computed<Tool[]>(() => [
  {
    label: 'Fotos laden',
    icon: 'pi pi-download',
    disabled: props.listWithFoto === 0,
    loading: props.isBusy,
    onClick: (): void => emit('load-photos'),
  },
  autoBearbeitung.value,
  {
    label: 'Alle entkoppeln',
    icon: 'pi pi-ban',
    disabled: noPhotos.value,
    onClick: (): void => emit('decouple-all'),
  },
]);
</script>

<template>
  <header class="toolbar">
    <!-- Übergeordneter Umschalter: Fotos importieren vs. vorhandene bearbeiten. -->
    <SelectButton
      :model-value="workflowMode"
      :options="WORKFLOW_OPTIONS"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      @update:model-value="emit('workflow-change', $event)"
    />

    <PhotoModeSelector v-if="!isEdit" :mode="mode" @mode-changed="emit('mode-change', $event)" />
    <template v-if="!isWebcam">
      <Button
        v-for="tool in isEdit ? editTools : importTools"
        :key="tool.label"
        :label="tool.label"
        :icon="tool.icon"
        severity="secondary"
        :disabled="tool.disabled"
        :loading="tool.loading"
        @click="tool.onClick"
      />
    </template>

    <template v-if="!isWebcam">
      <Button
        label="Zurücksetzen"
        icon="pi pi-refresh"
        severity="secondary"
        :disabled="noPhotos && !hasFolder"
        title="Ordner, Kacheln, Zuordnungen und Bearbeitungen verwerfen"
        @click="emit('reset')"
      />
      <ToggleButton
        :model-value="staging.showEditedOnly"
        :disabled="editedCount === 0"
        on-label="Nur bearbeitete"
        off-label="Nur bearbeitete"
        on-icon="pi pi-pencil"
        off-icon="pi pi-pencil"
        title="Nur die bearbeiteten Fotos anzeigen — der Bestand bleibt vollständig"
        @update:model-value="staging.setShowEditedOnly($event)"
      />
    </template>
    <span class="spacer" />
    <SaveAllButton
      v-if="!isWebcam"
      :assigned-count="isEdit ? pendingEditCount : staging.assignedCount"
      :is-busy="isBusy"
      @save="emit('save')"
    />
  </header>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.spacer {
  flex: 1;
}
</style>
