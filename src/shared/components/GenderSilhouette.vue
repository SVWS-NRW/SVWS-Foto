<script setup lang="ts">
import { computed } from 'vue';

/** Geschlecht als SVWS-Kürzel (`m`, `w`, `d`, `x`, …). */
const props = defineProps<{ geschlecht?: string | undefined }>();

/** Normalisiert das Kürzel auf die drei dargestellten Silhouetten. */
const variante = computed<'weiblich' | 'maennlich' | 'divers'>(() => {
  const kuerzel = (props.geschlecht ?? '').trim().toLowerCase().charAt(0);
  if (kuerzel === 'w' || kuerzel === 'f') {
    return 'weiblich';
  }
  if (kuerzel === 'm') {
    return 'maennlich';
  }
  return 'divers';
});
</script>

<template>
  <svg class="silhouette" viewBox="0 0 100 110" role="img" aria-label="Platzhalter">
    <template v-if="variante === 'weiblich'">
      <path d="M24,40 C24,16 40,8 50,8 C60,8 76,16 76,40 C76,54 69,60 64,62 L36,62 C31,60 24,54 24,40 Z" />
      <circle cx="50" cy="36" r="18" />
      <path d="M22,110 C22,84 34,72 50,72 C66,72 78,84 78,110 Z" />
    </template>
    <template v-else-if="variante === 'maennlich'">
      <circle cx="50" cy="34" r="19" />
      <path d="M14,110 L14,94 C14,78 30,68 50,68 C70,68 86,78 86,94 L86,110 Z" />
    </template>
    <template v-else>
      <circle cx="50" cy="34" r="19" />
      <path d="M20,110 C20,82 33,70 50,70 C67,70 80,82 80,110 Z" />
    </template>
  </svg>
</template>

<style scoped>
.silhouette {
  width: 60%;
  max-height: 100%;
  fill: var(--foto-placeholder);
}
</style>
