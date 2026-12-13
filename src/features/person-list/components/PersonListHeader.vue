<script setup lang="ts">
import PhotoFrame from '@/shared/components/PhotoFrame.vue';
import StudentListFilterBar from './StudentListFilterBar.vue';
import TeacherListFilterBar from './TeacherListFilterBar.vue';
import PersonPhotoPreview from './PersonPhotoPreview.vue';
import { useStudentList } from '../composables/useStudentList';
import { useStudentFilters } from '../composables/useStudentFilters';
import { useTeacherFilters } from '../composables/useTeacherFilters';
import { usePersonModeStore } from '@/stores/person-mode.store';

defineProps<{
  /** Markierte Person, deren gespeichertes Foto die Vorschau zeigt. */
  idPerson: number | null;
  /** Geschlecht der markierten Person — für den Platzhalter ohne Foto. */
  geschlecht: string | undefined;
  /** Das in dieser Sitzung neu zugeordnete Foto der markierten Person. */
  newPhotoUrl: string | null;
}>();
const emit = defineEmits<{ 'edit-stored': [idPerson: number] }>();

// Die Filterleisten sprechen mit ihrer eigenen Composable, weil ihre Felder
// nichts gemeinsam haben.
const mode = usePersonModeStore();
const { kataloge } = useStudentList();
const { filter, availableKlassen, availableKurse, setFilter, resetFilter } = useStudentFilters();
const teacher = useTeacherFilters();
</script>

<template>
  <div class="header-grid">
    <TeacherListFilterBar
      v-if="mode.isTeacherMode"
      class="filters"
      vertical
      :filter="teacher.filter.value"
      :personal-typen="teacher.availablePersonalTypen.value"
      @update:filter="teacher.setFilter"
      @reset="teacher.resetFilter"
    />
    <StudentListFilterBar
      v-else
      class="filters"
      vertical
      :filter="filter"
      :klassen="availableKlassen"
      :jahrgaenge="kataloge.jahrgaenge"
      :kurse="availableKurse"
      :status="kataloge.status"
      @update:filter="setFilter"
      @reset="resetFilter"
    />
    <PersonPhotoPreview :id-person="idPerson" :geschlecht="geschlecht" @edit="emit('edit-stored', $event)" />
    <PhotoFrame label="Neues Foto" :src="newPhotoUrl" :geschlecht="geschlecht" />
  </div>
</template>

<style scoped>
/* Kopfbereich 2:1:1 -> Filter (untereinander) : gespeichertes Foto : neues Foto.
   `stretch` zieht die Foto-Rahmen auf die Höhe der (höheren) Filterspalte,
   sodass sie unten bündig mit den Filterfeldern abschließen. */
.header-grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 0.75rem;
  align-items: stretch;
}
</style>
