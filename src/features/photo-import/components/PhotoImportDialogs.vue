<script setup lang="ts">
import PhotoEditorDialog from '@/features/image-editor/components/PhotoEditorDialog.vue';
import BatchResizeDialog from '@/features/image-tools/components/BatchResizeDialog.vue';
import PhotoBatchDialog from './PhotoBatchDialog.vue';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';
import type { PhotoBatchOptions, PhotoBatchResult } from '../types/photo-import.types';

defineProps<{
  editorVisible: boolean;
  batchVisible: boolean;
  resizeVisible: boolean;
  targetSize: number;
  editorBlob: Blob | null;
  editorInitial: PhotoEdit | null;
  /** Anzahl Fotos, auf die der Stapellauf wirkt. */
  batchCount: number;
  batchMarkedOnly: boolean;
  batchRunning: boolean;
  batchProgress: number;
  batchResult: PhotoBatchResult | null;
}>();
const emit = defineEmits<{
  'update:editorVisible': [value: boolean];
  'update:batchVisible': [value: boolean];
  'update:resizeVisible': [value: boolean];
  'editor-confirm': [edit: PhotoEdit];
  'editor-reset': [];
  'batch-run': [options: Omit<PhotoBatchOptions, 'tileIds'>];
}>();
</script>

<template>
  <PhotoEditorDialog
    :visible="editorVisible"
    :blob="editorBlob"
    :initial-edit="editorInitial"
    :target-size="targetSize"
    @update:visible="emit('update:editorVisible', $event)"
    @confirm="emit('editor-confirm', $event)"
    @reset="emit('editor-reset')"
  />

  <PhotoBatchDialog
    :visible="batchVisible"
    :count="batchCount"
    :marked-only="batchMarkedOnly"
    :is-running="batchRunning"
    :progress="batchProgress"
    :result="batchResult"
    @update:visible="emit('update:batchVisible', $event)"
    @run="emit('batch-run', $event)"
  />

  <BatchResizeDialog
    :visible="resizeVisible"
    :target-size="targetSize"
    @update:visible="emit('update:resizeVisible', $event)"
  />
</template>
