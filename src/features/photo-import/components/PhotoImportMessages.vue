<script setup lang="ts">
import Button from 'primevue/button';
import Message from 'primevue/message';
import ProgressStripe from '@/shared/components/ProgressStripe.vue';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';

defineProps<{
  isEdit: boolean;
  isWebcam: boolean;
  /** Anzahl Fotos im geöffneten Ordner, `null` ohne Ordner. */
  folderCount: number | null;
  listWithFoto: number;
  groupPlural: string;
  editedCount: number;
  decoupledCount: number;
  hint: string | null;
  errorMessage: string | null;
  showPreview: boolean;
  /** Vorschau-Fortschritt 0..1. */
  previewProgress: number;
}>();

const staging = usePhotoStagingStore();
</script>

<template>
  <Message v-if="isEdit && staging.tiles.length === 0" severity="info" :closable="false">
    {{ listWithFoto }} {{ groupPlural }} der aktuellen Liste haben ein Foto. Auf „Fotos laden“ klicken, um sie
    zu bearbeiten.
  </Message>
  <Message v-else-if="isEdit" severity="secondary" :closable="false">
    {{ staging.tiles.length }} Fotos geladen · {{ editedCount }} bearbeitet · {{ decoupledCount }} entkoppelt
  </Message>
  <Message v-if="folderCount === 0 && !isWebcam && !isEdit" severity="warn" :closable="false">
    Im gewählten Ordner liegen keine Fotos. Eingelesen werden JPG-, JPEG- und PNG-Dateien, die direkt im
    Ordner liegen (ohne Unterordner).
  </Message>
  <Message v-else-if="folderCount !== null && !isWebcam && !isEdit" severity="secondary" :closable="false">
    {{ folderCount }} Fotos · {{ staging.assignedCount }} zugeordnet · {{ staging.unassignedCount }} offen
  </Message>
  <Message v-if="hint" severity="warn" :closable="false">
    {{ hint }}
    <!-- Der Hinweis bleibt nicht bei der Feststellung stehen, sondern
         bietet den Ausweg gleich an. -->
    <Button
      v-if="staging.candidateIds.length > 0 && !staging.isListFromPhotos"
      class="hinweis-aktion"
      label="Liste aus den Fotos aufbauen"
      icon="pi pi-images"
      severity="warn"
      size="small"
      text
      @click="staging.setListFromPhotos(true)"
    />
  </Message>
  <Message v-if="errorMessage" severity="error" :closable="false">{{ errorMessage }}</Message>

  <div v-if="showPreview" class="vorschau">
    <span>Vorschauen werden erzeugt…</span>
    <ProgressStripe :value="previewProgress * 100" />
  </div>
</template>

<style scoped>
.hinweis-aktion {
  margin-left: 0.5rem;
}
.vorschau {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--foto-muted);
}
</style>
