<script setup lang="ts">
import Select from 'primevue/select';
import MultiSelect from 'primevue/multiselect';
import InputText from 'primevue/inputtext';
import Button from 'primevue/button';
import ToggleButton from 'primevue/togglebutton';
import type { Jahrgang, Klasse, Kurs, SchuelerStatus } from '@/shared/types/domain.types';
import type { StudentFilter } from '@/shared/types/student-filter.types';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';

// Reihenfolge der Filter: Status → Jahrgang → Klasse → Kurs.

withDefaults(
  defineProps<{
    filter: StudentFilter;
    klassen: Klasse[];
    jahrgaenge: Jahrgang[];
    kurse: Kurs[];
    status: SchuelerStatus[];
    vertical?: boolean;
  }>(),
  { vertical: false }
);
const emit = defineEmits<{
  'update:filter': [key: keyof StudentFilter, value: StudentFilter[keyof StudentFilter]];
  reset: [];
}>();

// Der Schalter „Liste aus Fotos“ steht im geteilten Zustand: Gefüllt wird er
// von der Kachelansicht (Trockenlauf der Zuordnung), gelesen hier.
const staging = usePhotoStagingStore();
</script>

<template>
  <div class="filter-bar" :class="{ 'filter-bar--vertical': vertical }">
    <div class="search-row">
      <InputText
        class="search"
        :model-value="filter.suchtext"
        placeholder="Name suchen…"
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
    <ToggleButton
      class="alle"
      :model-value="filter.showAll"
      on-label="Alle Schüler"
      off-label="Alle Schüler"
      on-icon="pi pi-users"
      off-icon="pi pi-users"
      :disabled="staging.isListFromPhotos"
      title="Ganze Schule anzeigen — der Fotostatus wird dann für alle Zeilen nachgeladen"
      @update:model-value="emit('update:filter', 'showAll', $event)"
    />
    <MultiSelect
      :model-value="filter.idsStatus"
      :options="status"
      option-label="text"
      option-value="id"
      placeholder="Status"
      :disabled="staging.isListFromPhotos"
      :max-selected-labels="2"
      @update:model-value="emit('update:filter', 'idsStatus', $event)"
    />
    <Select
      :model-value="filter.idJahrgang"
      :options="jahrgaenge"
      option-label="kuerzel"
      option-value="id"
      placeholder="Jahrgang"
      :disabled="staging.isListFromPhotos"
      show-clear
      @update:model-value="emit('update:filter', 'idJahrgang', $event)"
    />
    <Select
      :model-value="filter.idKlasse"
      :options="klassen"
      option-label="kuerzel"
      option-value="id"
      placeholder="Klasse"
      :disabled="staging.isListFromPhotos"
      show-clear
      @update:model-value="emit('update:filter', 'idKlasse', $event)"
    />
    <Select
      :model-value="filter.idKurs"
      :options="kurse"
      option-label="kuerzel"
      option-value="id"
      placeholder="Kurs"
      :disabled="staging.isListFromPhotos"
      show-clear
      filter
      @update:model-value="emit('update:filter', 'idKurs', $event)"
    />
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
/* Suche + Filter-löschen-Button auf einer Zeile. */
.search-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.search-row .search {
  flex: 1;
  min-width: 12rem;
}

/* Der Schalter reiht sich in die Feldbreite ein, statt eigene Größen zu setzen. */
.alle {
  white-space: nowrap;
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
.filter-bar--vertical :deep(.p-select),
.filter-bar--vertical :deep(.p-multiselect),
.filter-bar--vertical .alle {
  width: 100%;
  min-width: 0;
}
.filter-bar--vertical :deep(.p-button) {
  align-self: flex-end;
}
</style>
