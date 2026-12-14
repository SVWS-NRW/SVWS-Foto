<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import Message from 'primevue/message';
import Checkbox from 'primevue/checkbox';
import ProgressStripe from '@/shared/components/ProgressStripe.vue';

/**
 * Sicherheitsabfrage vor dem endgültigen Löschen gespeicherter Fotos.
 *
 * Bewusst zweistufig: Der Warnhinweis allein wird überlesen, deshalb muss die
 * Bestätigung **zusätzlich** angehakt werden, bevor die Schaltfläche greift.
 * Löschen lässt sich in SVWS nicht rückgängig machen — es gibt weder Papierkorb
 * noch Kopie in SVWS Foto.
 */
const props = defineProps<{
  visible: boolean;
  /** Anzahl betroffener Fotos. */
  count: number;
  /** Name des Schülers bei Einzellöschung, sonst `null`. */
  name: string | null;
  isRunning: boolean;
  /** Fortschritt 0..1. */
  progress: number;
}>();
const emit = defineEmits<{ 'update:visible': [value: boolean]; confirm: [] }>();

const verstanden = ref(false);

// Bei jedem Öffnen neu bestätigen lassen — ein Häkchen von vorhin zählt nicht.
watch(
  () => props.visible,
  (isVisible) => {
    if (isVisible) {
      verstanden.value = false;
    }
  }
);

const canDelete = computed(() => verstanden.value && props.count > 0 && !props.isRunning);
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Fotos endgültig löschen"
    :style="{ width: '32rem', maxWidth: '95vw' }"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="confirm">
      <Message severity="error" :closable="false">
        <b>Das lässt sich nicht rückgängig machen.</b> Die Fotos werden im SVWS-Server gelöscht; es gibt dort
        weder Papierkorb noch frühere Fassung.
      </Message>

      <p v-if="name !== null" class="scope">
        Gelöscht wird das gespeicherte Foto von <b>{{ name }}</b
        >.
      </p>
      <p v-else class="scope">
        Gelöscht werden die gespeicherten Fotos von <b>{{ count }} Schüler(n)</b> der aktuellen Filterung.
      </p>

      <label class="checkbox">
        <Checkbox v-model="verstanden" binary :disabled="isRunning" input-id="loeschen-verstanden" />
        <span>Ja, ich möchte {{ count === 1 ? 'dieses Foto' : 'diese Fotos' }} endgültig löschen.</span>
      </label>

      <ProgressStripe v-if="isRunning" :value="progress * 100" />
    </div>

    <template #footer>
      <Button
        label="Abbrechen"
        severity="secondary"
        text
        :disabled="isRunning"
        @click="emit('update:visible', false)"
      />
      <Button
        label="Endgültig löschen"
        icon="pi pi-trash"
        severity="danger"
        :disabled="!canDelete"
        :loading="isRunning"
        @click="emit('confirm')"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.confirm {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}
.scope {
  margin: 0;
}
.checkbox {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  cursor: pointer;
}
</style>
