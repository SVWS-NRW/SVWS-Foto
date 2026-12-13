<script setup lang="ts">
import Button from 'primevue/button';

defineProps<{ assignedCount: number; isBusy: boolean }>();
const emit = defineEmits<{ save: [] }>();
</script>

<template>
  <Button
    label="In Datenbank übertragen"
    icon="pi pi-database"
    :badge="assignedCount > 0 ? String(assignedCount) : undefined"
    :disabled="assignedCount === 0 || isBusy"
    :loading="isBusy"
    @click="emit('save')"
  />
</template>
