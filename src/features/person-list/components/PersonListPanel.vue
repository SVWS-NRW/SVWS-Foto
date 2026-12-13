<script setup lang="ts">
import { ref } from 'vue';
import ContextMenu from 'primevue/contextmenu';
import PhotoEditorDialog from '@/features/image-editor/components/PhotoEditorDialog.vue';
import { useSessionStore } from '@/stores/session.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import PersonListHeader from './PersonListHeader.vue';
import PersonListMessages from './PersonListMessages.vue';
import PersonTable from './PersonTable.vue';
import PersonListFooter from './PersonListFooter.vue';
import DeletePhotosDialog from './DeletePhotosDialog.vue';
import { usePersonList } from '../composables/usePersonList';
import { usePersonListSync } from '../composables/usePersonListSync';
import { usePersonListView } from '../composables/usePersonListView';
import { usePersonSelection } from '../composables/usePersonSelection';
import { usePersonPhotoDeletion } from '../composables/usePersonPhotoDeletion';
import { usePersonStoredPhoto } from '../composables/usePersonStoredPhoto';
import { usePersonRowMenu } from '../composables/usePersonRowMenu';
import type { PersonRowViewModel } from '../types/person-list.types';

const props = defineProps<{ targetSize: number }>();

const session = useSessionStore();
const staging = usePhotoStagingStore();
const personList = usePersonList();
const { rows, hasActiveFilter, matchCount, errorMessage } = personList;
usePersonListSync(personList);
const { isTableLoading, personNoun } = usePersonListView(personList);
const selection = usePersonSelection(personList);
const { selectedPerson, newPhotoUrl, selectedRow } = selection;

const deletion = usePersonPhotoDeletion(rows);
const {
  visible: deleteVisible,
  ids: deleteIds,
  name: deleteName,
  idsWithFoto,
  deleteFilteredTitle,
} = deletion;
const storedPhoto = usePersonStoredPhoto(rows, () => props.targetSize);
const { isVisible: editorVisible, blob: editorBlob, errorMessage: editErrorMessage } = storedPhoto.edit;
const rowMenu = usePersonRowMenu({
  editStored: storedPhoto.open,
  downloadStored: (idPerson) => void storedPhoto.download(idPerson),
  deleteStored: deletion.askOne,
});
const rowMenuItems = rowMenu.items;
const rowMenuEl = ref<InstanceType<typeof ContextMenu> | null>(null);

/** Rechtsklick auf eine Zeile: Person markieren und Menü öffnen. */
function onRowContext(event: Event, row: PersonRowViewModel): void {
  rowMenu.prepare(row.id);
  rowMenuEl.value?.show(event);
}
</script>

<template>
  <section class="student-panel">
    <PersonListHeader
      :id-person="staging.selectedPersonId"
      :geschlecht="selectedPerson?.geschlecht"
      :new-photo-url="newPhotoUrl"
      @edit-stored="storedPhoto.openFromPreview"
    />

    <PersonListMessages
      :error-message="errorMessage"
      :edit-error-message="editErrorMessage"
      :has-active-filter="hasActiveFilter"
    />

    <PersonTable
      :rows="rows"
      :is-loading="isTableLoading"
      :selected-row="selectedRow"
      :row-class="selection.rowClass"
      @select="selection.select"
      @contextmenu="onRowContext"
    />

    <ContextMenu ref="rowMenuEl" :model="rowMenuItems" />

    <DeletePhotosDialog
      v-model:visible="deleteVisible"
      :count="deleteIds.length"
      :name="deleteName"
      :is-running="deletion.isRunning.value"
      :progress="deletion.progress.value"
      @confirm="deletion.confirm"
    />

    <PhotoEditorDialog
      v-model:visible="editorVisible"
      :blob="editorBlob"
      :initial-edit="null"
      :target-size="targetSize"
      @confirm="storedPhoto.confirm"
      @reset="storedPhoto.edit.close()"
    />

    <PersonListFooter
      :match-count="matchCount"
      :person-noun="personNoun"
      :count-with-foto="idsWithFoto.length"
      :can-edit-fotos="session.canEditFotos"
      :delete-title="deleteFilteredTitle"
      @delete-filtered="deletion.askFiltered"
    />
  </section>
</template>

<style scoped>
.student-panel {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  min-height: 0;
}
</style>
