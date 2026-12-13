<script setup lang="ts">
import Select from 'primevue/select';
import InputText from 'primevue/inputtext';
import Button from 'primevue/button';
import ToggleButton from 'primevue/togglebutton';
import type { TeacherFilter } from '@/shared/types/teacher-filter.types';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';

// Reihenfolge der Filter: Suche → Sichtbarkeit → Personaltyp → Foto.
//
// Kein Schalter „Alle anzeigen“ wie im Schülermodus: Dort schützt er vor dem
// teuren Fotostatus je Zeile. Das Kollegium kommt samt Fotostatus in einem
// Abruf — eine Sperre wäre hier eine Schikane ohne Anlass.

defineProps<{
  filter: TeacherFilter;
  personalTypen: string[];
  vertical?: boolean;
}>();

// Der Schalter „Liste aus Fotos“ steht im geteilten Zustand: Gefüllt wird er
// von der Kachelansicht (Trockenlauf der Zuordnung), gelesen hier.
const staging = usePhotoStagingStore();

const emit = defineEmits<{
  'update:filter': [key: keyof TeacherFilter, value: TeacherFilter[keyof TeacherFilter]];
  reset: [];
}>();

/** Die drei Sichtbarkeitsstufen — SVWS führt „aktiv“ und „sichtbar“ getrennt. */
const sichtbarkeiten = [
  { value: 'aktiv', text: 'Aktive' },
  { value: 'sichtbar', text: 'Sichtbare' },
  { value: 'alle', text: 'Alle' },
];

/**
 * Den Fotostatus gibt es **nur** hier als Filter: Im Lehrermodus steht er nach
 * dem Laden für jede Zeile fest, im Schülermodus nur für die gesehenen.
 */
const fotoStufen = [
  { value: 'alle', text: 'Foto: alle' },
  { value: 'mit', text: 'Mit Foto' },
  { value: 'ohne', text: 'Ohne Foto' },
];
</script>

<template>
  <div class="filter-bar" :class="{ 'filter-bar--vertical': vertical }">
    <div class="search-row">
      <InputText
        class="search"
        :model-value="filter.suchtext"
        placeholder="Name oder Kürzel suchen…"
        :disabled="staging.isListFromPhotos"
        @update:model-value="emit('update:filter', 'suchtext', $event ?? '')"
      />
      <Button
        icon="pi pi-filter-slash"
        severity="secondary"
        aria-label="Filter löschen"
        title="Filter löschen"
        @click="emit('reset')"
      />
    </div>
    <ToggleButton
      class="alle"
      :model-value="staging.isListFromPhotos"
      :disabled="staging.candidateIds.length === 0"
      on-label="Liste aus Fotos"
      off-label="Liste aus Fotos"
      on-icon="pi pi-images"
      off-icon="pi pi-images"
      title="Die Liste aus den geladenen Fotos aufbauen — die übrigen Filter sind dann wirkungslos"
      @update:model-value="staging.setListFromPhotos($event)"
    />
    <Select
      :model-value="filter.sichtbarkeit"
      :options="sichtbarkeiten"
      :disabled="staging.isListFromPhotos"
      option-label="text"
      option-value="value"
      title="„Aktive“ zeigt, wer im Kollegium steht und sichtbar geschaltet ist"
      @update:model-value="emit('update:filter', 'sichtbarkeit', $event)"
    />
    <Select
      :model-value="filter.personalTyp"
      :options="personalTypen"
      placeholder="Personaltyp"
      :disabled="staging.isListFromPhotos"
      show-clear
      @update:model-value="emit('update:filter', 'personalTyp', $event)"
    />
    <Select
      :model-value="filter.fotoStatus"
      :options="fotoStufen"
      :disabled="staging.isListFromPhotos"
      option-label="text"
      option-value="value"
      @update:model-value="emit('update:filter', 'fotoStatus', $event)"
    />
  </div>
</template>

<style scoped>
/* Gleiche Maße wie die Schüler-Filterleiste — beide Modi sollen sich beim
   Umschalten nicht verschieben. */
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.search-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.search-row .search {
  flex: 1;
  min-width: 12rem;
}

/* Vertikale Anordnung: Filter untereinander, jedes Feld volle Breite. */
.filter-bar--vertical {
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: stretch;
}
.filter-bar--vertical .search-row {
  width: 100%;
}
.filter-bar--vertical .search-row .search {
  min-width: 0;
}
.filter-bar--vertical :deep(.p-select) {
  width: 100%;
  min-width: 0;
}
.filter-bar--vertical :deep(.p-button) {
  align-self: flex-end;
}
</style>
