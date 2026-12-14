<script setup lang="ts">
import { ref } from 'vue';
import SelectButton from 'primevue/selectbutton';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import { usePersonMode } from '../composables/usePersonMode';
import type { PersonModus } from '@/shared/types/domain.types';

const { modus, optionen, hasOpenAssignments, switchMode } = usePersonMode();

/** Ziel eines Wechsels, der noch auf die Bestätigung wartet. */
const pendingTarget = ref<PersonModus | null>(null);

/**
 * Schlüssel des Umschalters. Der `SelectButton` hält die angeklickte Option
 * selbst fest; bleibt `modus` nach einem abgebrochenen Wechsel gleich, setzt
 * ihn nichts zurück. Ein neuer Schlüssel zeichnet ihn wieder aus `modus`.
 */
const switchKey = ref(0);

/**
 * Ein Wechsel verwirft die Zuordnungen der laufenden Sitzung — sie zeigen auf
 * Kennungen der alten Liste. Ohne Zuordnungen gibt es nichts zu verlieren, dann
 * wird nicht gefragt.
 */
async function onSwitch(target: PersonModus | null): Promise<void> {
  if (target === null || target === modus.value) {
    return;
  }
  if (hasOpenAssignments.value) {
    pendingTarget.value = target;
    return;
  }
  await switchMode(target);
}

/** Bricht einen vorgemerkten Wechsel ab; der Umschalter zeigt wieder den aktuellen Kreis. */
function abbrechen(): void {
  pendingTarget.value = null;
  switchKey.value += 1;
}

async function bestaetigen(): Promise<void> {
  const target = pendingTarget.value;
  pendingTarget.value = null;
  if (target !== null) {
    await switchMode(target);
  }
}
</script>

<template>
  <SelectButton
    :key="switchKey"
    :model-value="modus"
    :options="optionen"
    option-label="text"
    option-value="value"
    option-disabled="disabled"
    :allow-empty="false"
    aria-label="Personenkreis"
    class="mode-switch"
    @update:model-value="onSwitch"
  >
    <template #option="{ option }">
      <span :title="option.grund" class="mode-option">
        <i :class="option.icon" />
        <span class="mode-text">{{ option.text }}</span>
      </span>
    </template>
  </SelectButton>

  <Dialog
    :visible="pendingTarget !== null"
    modal
    header="Personenkreis wechseln?"
    :style="{ width: '28rem' }"
    @update:visible="abbrechen"
  >
    <p>
      In dieser Sitzung sind Fotos zugeordnet, die noch nicht übertragen wurden. Beim Wechsel gehen diese
      Zuordnungen verloren — sie zeigen auf die bisherige Liste.
    </p>
    <template #footer>
      <Button label="Abbrechen" severity="secondary" text @click="abbrechen" />
      <Button label="Wechseln und verwerfen" severity="danger" @click="bestaetigen" />
    </template>
  </Dialog>
</template>

<style scoped>
/* Der Umschalter sitzt in der Werkzeugleiste und muss deren Höhe halten —
   PrimeVue-Größenparität nicht durch eigene Maße brechen. */
.mode-switch :deep(.p-togglebutton) {
  padding: 0.15rem 0.55rem;
  font-size: 0.8rem;
}
.mode-option {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  white-space: nowrap;
}
.mode-option .pi {
  font-size: 0.8rem;
}

/* Auf schmalen Fenstern bleibt nur das Symbol — die Leiste soll nicht umbrechen. */
@media (max-width: 900px) {
  .mode-text {
    display: none;
  }
}
</style>
