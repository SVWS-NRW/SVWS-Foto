<script setup lang="ts">
import PhotoFrame from '@/shared/components/PhotoFrame.vue';
import { usePersonPhoto } from '../composables/usePersonPhoto';
import { usePersonListStore } from '@/stores/person-list.facade';

const props = defineProps<{ idPerson: number | null; geschlecht?: string | undefined }>();
const emit = defineEmits<{ edit: [idPerson: number] }>();

// Die Fotoversion steigt, sobald ein gespeichertes Foto geändert wurde — dann
// zeigt die Vorschau sonst weiter das alte Bild. Sie wird bei jeder Auswertung
// neu geholt, damit auch ein Moduswechsel sie erneuert.
const { previewUrl, isLoading } = usePersonPhoto(
  () => props.idPerson,
  () => usePersonListStore().fotoVersion
);

/** Doppelklick auf ein vorhandenes Foto öffnet den Editor. */
function onDoubleClick(): void {
  if (props.idPerson !== null && previewUrl.value !== null) {
    emit('edit', props.idPerson);
  }
}
</script>

<template>
  <PhotoFrame
    label="Gespeichertes Foto"
    :src="previewUrl"
    :geschlecht="geschlecht"
    :is-loading="isLoading"
    :title="previewUrl ? 'Doppelklick: Foto bearbeiten' : undefined"
    @dblclick="onDoubleClick"
  />
</template>
