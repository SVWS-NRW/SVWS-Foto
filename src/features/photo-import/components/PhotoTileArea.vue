<script setup lang="ts">
import { ref, toRef } from 'vue';
import ContextMenu from 'primevue/contextmenu';
import PhotoTileGrid from './PhotoTileGrid.vue';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { usePhotoTileActions } from '../composables/usePhotoTileActions';
import { usePhotoTileMenu } from '../composables/usePhotoTileMenu';

const props = defineProps<{ isEdit: boolean }>();
const emit = defineEmits<{
  'open-editor': [tileId: string];
  'reset-edit': [tileId: string];
}>();

const staging = usePhotoStagingStore();
const actions = usePhotoTileActions((tileId) => emit('open-editor', tileId));
const menu = usePhotoTileMenu(toRef(props, 'isEdit'), {
  openEditor: (tileId) => emit('open-editor', tileId),
  resetEdit: (tileId) => emit('reset-edit', tileId),
});
const menuItems = menu.items;
const tileMenu = ref<InstanceType<typeof ContextMenu> | null>(null);

/** Rechtsklick: Kachel vormerken und das Kontextmenü an der Mausposition öffnen. */
function onTileContext(tileId: string, event: MouseEvent): void {
  menu.prepare(tileId);
  tileMenu.value?.show(event);
}
</script>

<template>
  <div class="tile-area">
    <PhotoTileGrid
      class="grid"
      :tiles="staging.visibleTiles"
      :selected-tile-ids="staging.selectedTileIds"
      :pulse-person-id="staging.pulsePersonId"
      @select="actions.select"
      @activate="actions.activate"
      @contextmenu="onTileContext"
    />
    <ContextMenu ref="tileMenu" :model="menuItems" />
  </div>
</template>

<style scoped>
/* Der Bereich füllt den Platz im Panel; das Raster darin scrollt selbst. */
.tile-area {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.grid {
  flex: 1;
  min-height: 0;
}
</style>
