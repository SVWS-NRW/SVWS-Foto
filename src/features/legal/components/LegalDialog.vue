<script setup lang="ts">
import Dialog from 'primevue/dialog';
import ProgressSpinner from 'primevue/progressspinner';

defineProps<{
  visible: boolean;
  header: string;
  /** Bereits bereinigtes HTML (siehe `MarkdownRendererService`). */
  html: string;
  isLoading?: boolean;
  /** Anwendertext statt des Inhalts, falls das Laden scheiterte. */
  error?: string;
}>();
const emit = defineEmits<{ 'update:visible': [value: boolean] }>();
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    :header="header"
    :style="{ width: '40rem', maxWidth: '95vw' }"
    @update:visible="emit('update:visible', $event)"
  >
    <ProgressSpinner
      v-if="isLoading"
      class="legal-dialog__spinner"
      stroke-width="4"
      aria-label="Wird geladen"
    />
    <p v-else-if="error" class="legal-dialog__error" role="alert">{{ error }}</p>
    <!-- eslint-disable-next-line vue/no-v-html -- `html` ist bereits bereinigt -->
    <div v-else class="legal-dialog__content" v-html="html" />
  </Dialog>
</template>

<style scoped>
.legal-dialog__spinner {
  display: block;
  width: 2rem;
  height: 2rem;
  margin: 1rem auto;
}
.legal-dialog__error {
  margin: 0;
  color: var(--foto-danger);
}
.legal-dialog__content {
  max-height: 60vh;
  overflow-y: auto;
  line-height: 1.5;
}
.legal-dialog__content :deep(h1),
.legal-dialog__content :deep(h2),
.legal-dialog__content :deep(h3) {
  margin: 1.25rem 0 0.5rem;
  font-size: 1.05rem;
}
.legal-dialog__content :deep(h1) {
  margin-top: 0;
  font-size: 1.2rem;
}
.legal-dialog__content :deep(p),
.legal-dialog__content :deep(ul) {
  margin: 0 0 0.75rem;
}
.legal-dialog__content :deep(a) {
  color: var(--accent);
}
</style>
