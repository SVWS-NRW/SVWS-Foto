<script setup lang="ts">
import PhotoTile from './PhotoTile.vue';
import type { SelectModifiers } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

const props = defineProps<{
  tiles: readonly PhotoTileViewModel[];
  selectedTileIds: readonly string[];
  pulsePersonId: number | null;
}>();
const emit = defineEmits<{
  select: [tileId: string, modifiers: SelectModifiers];
  activate: [tileId: string];
  contextmenu: [tileId: string, event: MouseEvent];
}>();

/** `true`, wenn die Kachel dem gerade pulsierenden Schüler zugeordnet ist. */
function isPulsing(tile: PhotoTileViewModel): boolean {
  return tile.assignedPersonId !== null && tile.assignedPersonId === props.pulsePersonId;
}
</script>

<template>
  <div class="tile-grid">
    <PhotoTile
      v-for="tile in tiles"
      :key="tile.id"
      :tile="tile"
      :is-selected="selectedTileIds.includes(tile.id)"
      :is-pulsing="isPulsing(tile)"
      @select="(id, modifiers) => emit('select', id, modifiers)"
      @activate="emit('activate', $event)"
      @contextmenu="(id, event) => emit('contextmenu', id, event)"
    />
    <p v-if="tiles.length === 0" class="empty">Noch keine Fotos eingelesen.</p>
  </div>
</template>

<style scoped>
.tile-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  gap: 0.5rem;
  overflow-y: auto;
  align-content: start;
}
.empty {
  grid-column: 1 / -1;
  color: var(--foto-muted);
  text-align: center;
  margin-top: 2rem;
}
</style>
