<script setup lang="ts">
import { watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputNumber from 'primevue/inputnumber';
import Checkbox from 'primevue/checkbox';
import Select from 'primevue/select';
import Message from 'primevue/message';
import Button from 'primevue/button';
import { MIN_TARGET_SIZE, MAX_TARGET_SIZE } from '@/shared/services/image-scaling.service';
import { useSettingsForm } from '../composables/useSettingsForm';

const props = defineProps<{ visible: boolean }>();
const emit = defineEmits<{ 'update:visible': [value: boolean]; saved: [targetSize: number] }>();

const {
  targetSize,
  kennwortMerken,
  einwilligungsart,
  einwilligungsartOptionen,
  einwilligungsartHinweis,
  saveError,
  isSaving,
  canRememberPassword,
  isDesktop,
  open,
  submit,
} = useSettingsForm();

watch(
  () => props.visible,
  async (isVisible) => {
    if (isVisible) {
      await open();
    }
  }
);

/**
 * Speichert und schließt. Das Schließen erfolgt **vor** dem `saved`-Ereignis,
 * damit ein Problem in dessen Behandlung das Speichern nicht mehr aufhalten kann.
 */
async function onSave(): Promise<void> {
  const savedSize = await submit();
  if (savedSize === null) {
    return;
  }
  emit('update:visible', false);
  emit('saved', savedSize);
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Einstellungen"
    :style="{ width: '34rem', maxWidth: '95vw' }"
    @update:visible="emit('update:visible', $event)"
  >
    <Message v-if="saveError" severity="error" :closable="false">{{ saveError }}</Message>

    <div class="settings">
      <div class="field">
        <label for="target-size">Standard-Zielgröße</label>
        <InputNumber
          v-model="targetSize"
          input-id="target-size"
          :min="MIN_TARGET_SIZE"
          :max="MAX_TARGET_SIZE"
          suffix=" px"
          show-buttons
          fluid
        />
        <small class="hint">
          Längere Seite des gespeicherten Fotos, {{ MIN_TARGET_SIZE }} bis {{ MAX_TARGET_SIZE }} px.
        </small>
      </div>

      <div class="field">
        <label for="einwilligungsart">Einwilligungsart für die Foto-Kennzeichnung</label>
        <Select
          v-model="einwilligungsart"
          input-id="einwilligungsart"
          :options="einwilligungsartOptionen"
          option-label="label"
          option-value="value"
          :disabled="einwilligungsartOptionen.length === 0"
          placeholder="Automatisch erkennen"
          fluid
        />
        <small class="hint">
          Die Einwilligungsarten legt Ihre Schule im SVWS-Server selbst fest — wählen Sie hier die, die die
          Verwendung von Fotos regelt (z.&nbsp;B. &bdquo;Recht am Bild&ldquo;).
        </small>
        <small v-if="einwilligungsartHinweis" class="hint hint--warn">{{ einwilligungsartHinweis }}</small>
      </div>

      <div v-if="isDesktop" class="field">
        <div class="field--check">
          <Checkbox
            v-model="kennwortMerken"
            input-id="kennwort-merken"
            binary
            :disabled="!canRememberPassword"
          />
          <label for="kennwort-merken">Kennwort im sicheren Speicher dieses Computers merken</label>
        </div>
        <small v-if="!canRememberPassword" class="hint" data-testid="kennwort-merken-hinweis">
          Auf diesem Computer ist kein sicherer Schlüsselspeicher verfügbar.
        </small>
      </div>
    </div>
    <template #footer>
      <Button label="Abbrechen" severity="secondary" text @click="emit('update:visible', false)" />
      <Button label="Speichern" icon="pi pi-check" :loading="isSaving" @click="onSave" />
    </template>
  </Dialog>
</template>

<style scoped>
.settings {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

/* Ein Feld: Beschriftung, Eingabe, Erläuterung — immer in dieser Reihenfolge. */
.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.field > label {
  font-size: 0.9rem;
  font-weight: 600;
}

/* Ankreuzfeld: Kasten und Beschriftung nebeneinander, auf der Grundlinie der
   übrigen Felder ausgerichtet statt mittig im Dialog. */
.field--check {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.6rem;
}
.field--check > label {
  font-size: 0.9rem;
  font-weight: 400;
  cursor: pointer;
}

.hint {
  font-size: 0.8rem;
  line-height: 1.35;
  color: var(--foto-muted);
}
.hint--warn {
  color: var(--foto-warning);
}
</style>
