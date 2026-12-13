<script setup lang="ts">
import { ref } from 'vue';
import WebcamCapturePanel from '@/features/webcam-capture/components/WebcamCapturePanel.vue';
import { usePersonList } from '@/features/person-list/composables/usePersonList';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import PhotoImportToolbar from './PhotoImportToolbar.vue';
import PhotoImportMessages from './PhotoImportMessages.vue';
import PhotoTileArea from './PhotoTileArea.vue';
import PhotoImportDialogs from './PhotoImportDialogs.vue';
import { usePhotoImport } from '../composables/usePhotoImport';
import { usePhotoImportView } from '../composables/usePhotoImportView';
import { usePhotoImportCommands } from '../composables/usePhotoImportCommands';
import { usePhotoImportWatchers } from '../composables/usePhotoImportWatchers';
import { usePhotoEditorDialog } from '../composables/usePhotoEditorDialog';
import { usePhotoBatchDialog } from '../composables/usePhotoBatchDialog';

const props = defineProps<{ targetSize: number }>();

const staging = usePhotoStagingStore();
// Gefilterte Zeilen der linken Liste — sie stehen bewusst VOR dem Foto-Import:
// Er bekommt sie als Funktion mit, damit die Zuordnung der Filterung folgt.
const { rows } = usePersonList();
const photoImport = usePhotoImport({ visibleIds: () => rows.value.map((row) => row.id) });
const { workflowMode, mode, folder, isBusy, previewProgress, hint, errorMessage } = photoImport;
const { editedCount, decoupledCount, pendingEditCount, setMode, selectAndReadFolder } = photoImport;
const { isEdit, isWebcam, showPreview, listWithFoto, groupPlural } = usePhotoImportView(photoImport, rows);
const commands = usePhotoImportCommands(photoImport, rows);
usePhotoImportWatchers(photoImport, isEdit);

const editor = usePhotoEditorDialog(photoImport);
const { visible: editorVisible, blob: editorBlob, initialEdit: editorInitial } = editor;
const batch = usePhotoBatchDialog(photoImport);
const { visible: batchVisible, isRunning: batchRunning, progress: batchProgress } = batch;
const { result: batchResult, scopeIds: batchScopeIds } = batch;
// „Verkleinern“-Dialog (aus der Kopfzeile hierher gewandert — gehört zum Import).
const showResize = ref(false);

/** Öffnet die Stapelverarbeitung (Werkzeugleiste bzw. Menüleiste). */
const openBatchDialog = batch.open;
defineExpose({ openBatchDialog });
</script>

<template>
  <section class="import-panel">
    <PhotoImportToolbar
      :workflow-mode="workflowMode"
      :mode="mode"
      :is-edit="isEdit"
      :is-webcam="isWebcam"
      :is-busy="isBusy"
      :has-folder="folder !== null"
      :edited-count="editedCount"
      :pending-edit-count="pendingEditCount"
      :list-with-foto="listWithFoto"
      @workflow-change="commands.changeWorkflow"
      @mode-change="setMode"
      @open-folder="selectAndReadFolder"
      @unassign-all="commands.unassignAll"
      @open-batch="openBatchDialog"
      @open-resize="showResize = true"
      @load-photos="commands.reloadEditPhotos"
      @decouple-all="commands.decoupleAll"
      @reset="commands.reset"
      @save="commands.save(props.targetSize)"
    />

    <PhotoImportMessages
      :is-edit="isEdit"
      :is-webcam="isWebcam"
      :folder-count="folder ? folder.fotos.length : null"
      :list-with-foto="listWithFoto"
      :group-plural="groupPlural"
      :edited-count="editedCount"
      :decoupled-count="decoupledCount"
      :hint="hint"
      :error-message="errorMessage"
      :show-preview="showPreview"
      :preview-progress="previewProgress"
    />

    <WebcamCapturePanel v-if="isWebcam" class="content" />
    <PhotoTileArea
      v-else
      class="content"
      :is-edit="isEdit"
      @open-editor="editor.open"
      @reset-edit="photoImport.resetEdit"
    />

    <PhotoImportDialogs
      v-model:editor-visible="editorVisible"
      v-model:batch-visible="batchVisible"
      v-model:resize-visible="showResize"
      :target-size="targetSize"
      :editor-blob="editorBlob"
      :editor-initial="editorInitial"
      :batch-count="batchScopeIds ? batchScopeIds.length : staging.tiles.length"
      :batch-marked-only="batchScopeIds !== null"
      :batch-running="batchRunning"
      :batch-progress="batchProgress"
      :batch-result="batchResult"
      @editor-confirm="editor.confirm"
      @editor-reset="editor.reset"
      @batch-run="batch.run"
    />
  </section>
</template>

<style scoped>
.import-panel {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  min-height: 0;
}
.content {
  flex: 1;
  min-height: 0;
}
</style>
