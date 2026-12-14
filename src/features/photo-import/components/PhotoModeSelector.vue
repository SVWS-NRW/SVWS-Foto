<script setup lang="ts">
import { computed } from 'vue';
import Select from 'primevue/select';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { personBezeichnung } from '@/shared/utils/person-bezeichnung';
import type { PhotoImportMode } from '../types/photo-import.types';

defineProps<{ mode: PhotoImportMode }>();
const emit = defineEmits<{ 'mode-changed': [mode: PhotoImportMode] }>();

const personMode = usePersonModeStore();

/**
 * Auswahl der fünf Aufnahme- und Zuordnungsmodi.
 *
 * Die Kennung im Modus „Dateiname = …" richtet sich nach dem Personenkreis:
 * Im Lehrermodus sucht die Zuordnung Lehrer-IDs, nicht Schüler-IDs.
 */
const OPTIONS = computed<{ label: string; value: PhotoImportMode }[]>(() => [
  { label: 'Manuell zuordnen', value: 'manual' },
  { label: 'Bildimport.txt (automatisch)', value: 'bildimportTxt' },
  { label: `Dateiname = ${personBezeichnung(personMode.modus).kennung}`, value: 'filenameId' },
  { label: 'meta.xml (Fotografen-CD)', value: 'metaXml' },
  { label: 'Webcam-Aufnahme', value: 'webcam' },
]);
</script>

<template>
  <Select
    :model-value="mode"
    :options="OPTIONS"
    option-label="label"
    option-value="value"
    @update:model-value="emit('mode-changed', $event)"
  />
</template>
