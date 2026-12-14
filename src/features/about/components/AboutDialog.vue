<script setup lang="ts">
import Dialog from 'primevue/dialog';
import { APP_INFO } from '../app-info';

defineProps<{ visible: boolean }>();
const emit = defineEmits<{ 'update:visible': [value: boolean] }>();
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Über diese Software"
    :style="{ width: '28rem', maxWidth: '95vw' }"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="about">
      <h2>{{ APP_INFO.name }}</h2>
      <p class="beschreibung">{{ APP_INFO.description }}</p>
      <dl>
        <dt>Version</dt>
        <dd>{{ APP_INFO.version }}</dd>
        <dt>Quellcode</dt>
        <dd>
          <a :href="APP_INFO.repositoryUrl" target="_blank" rel="noopener noreferrer">{{
            APP_INFO.repositoryUrl
          }}</a>
        </dd>
        <dt>Probleme melden</dt>
        <dd>
          <a :href="APP_INFO.issuesUrl" target="_blank" rel="noopener noreferrer">{{ APP_INFO.issuesUrl }}</a>
        </dd>
      </dl>

      <p class="copyright">{{ APP_INFO.copyright }}</p>
    </div>
  </Dialog>
</template>

<style scoped>
.about h2 {
  margin: 0 0 0.25rem;
  font-size: 1.15rem;
}
.beschreibung {
  margin: 0 0 1rem;
  color: var(--foto-muted);
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.35rem 1rem;
  margin: 0;
}
dt {
  font-weight: 600;
  color: var(--foto-muted);
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
}
.copyright {
  margin: 1rem 0 0;
  font-size: 0.8rem;
  color: var(--foto-muted);
}
</style>
