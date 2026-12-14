<script setup lang="ts">
import Button from 'primevue/button';

defineProps<{
  /** Anzahl der sichtbaren Zeilen. */
  matchCount: number;
  /** „Schüler:innen“ bzw. „Lehrkräfte“. */
  personNoun: string;
  /** Anzahl sichtbarer Zeilen mit gespeichertem Foto. */
  countWithFoto: number;
  /** Darf der Benutzer Fotos ändern? */
  canEditFotos: boolean;
  /** Tooltip der Lösch-Schaltfläche. */
  deleteTitle: string;
}>();
const emit = defineEmits<{ 'delete-filtered': [] }>();
</script>

<template>
  <footer class="count">
    <span>{{ matchCount }} {{ personNoun }}</span>
    <span class="spacer" />
    <Button
      label="Fotos der Filterung löschen…"
      icon="pi pi-trash"
      severity="danger"
      text
      size="small"
      :disabled="!canEditFotos || countWithFoto === 0"
      :title="deleteTitle"
      @click="emit('delete-filtered')"
    />
  </footer>
</template>

<style scoped>
.count {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: var(--foto-muted);
}
.count .spacer {
  flex: 1;
}
</style>
