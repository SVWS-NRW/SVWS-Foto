<script setup lang="ts">
/** Ampel-Symbol: grün = Foto vorhanden/zugeordnet, rot = fehlt/nicht zuordenbar. */
withDefaults(defineProps<{ isPositive: boolean; title?: string }>(), { title: '' });
</script>

<template>
  <span
    class="status-icon"
    :class="isPositive ? 'status-icon--positive' : 'status-icon--negative'"
    :title="title"
    role="img"
    :aria-label="title"
  />
</template>

<style scoped>
.status-icon {
  display: inline-block;
  flex: none; /* im Flex-Layout nicht stauchen -> bleibt rund */
  width: 0.75rem;
  height: 0.75rem;
  aspect-ratio: 1;
  border-radius: 50%;
}
.status-icon--positive {
  background-color: var(--foto-ok);
}
.status-icon--negative {
  background-color: var(--foto-danger);
}
</style>
