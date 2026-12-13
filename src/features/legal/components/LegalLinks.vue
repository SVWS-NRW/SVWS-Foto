<script setup lang="ts">
import { ref } from 'vue';
import LegalDialog from './LegalDialog.vue';
import { useLegalTexts } from '../composables/useLegalTexts';

const { helpUrl, privacyHtml, impressumHtml, isImpressumLoading, impressumError, loadImpressum } =
  useLegalTexts();
const isImpressumOpen = ref(false);
const isPrivacyOpen = ref(false);

function openImpressum(): void {
  isImpressumOpen.value = true;
  void loadImpressum();
}
</script>

<template>
  <nav class="legal-links" aria-label="Hilfe und rechtliche Hinweise">
    <a class="legal-links__item" :href="helpUrl" target="_blank" rel="noopener noreferrer">Hilfe</a>
    <button class="legal-links__item" type="button" @click="openImpressum">Impressum</button>
    <button class="legal-links__item" type="button" @click="isPrivacyOpen = true">Datenschutzhinweise</button>
  </nav>

  <LegalDialog
    v-model:visible="isImpressumOpen"
    header="Impressum"
    :html="impressumHtml"
    :is-loading="isImpressumLoading"
    :error="impressumError"
  />
  <LegalDialog v-model:visible="isPrivacyOpen" header="Datenschutzhinweise" :html="privacyHtml" />
</template>

<style scoped>
.legal-links {
  display: flex;
  justify-content: center;
  gap: 1.25rem;
  margin-top: 1rem;
}
.legal-links__item {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.85rem;
  color: var(--foto-muted);
  text-decoration: none;
  cursor: pointer;
}
.legal-links__item:hover {
  color: var(--accent);
  text-decoration: underline;
}
</style>
