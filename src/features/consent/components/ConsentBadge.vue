<script setup lang="ts">
import { ref, watch } from 'vue';
import { useConsentStatus } from '../composables/useConsentStatus';
import { usePersonModeStore } from '@/stores/person-mode.store';
import type { ConsentStatus } from '../services/consent.service';

const props = defineProps<{ idPerson: number }>();

const consent = useConsentStatus();
const mode = usePersonModeStore();
const status = ref<ConsentStatus>('unknown');

/** Icon und Farbe je Einwilligungsstatus. */
const ICONS: Readonly<Record<ConsentStatus, { icon: string; color: string }>> = {
  granted: { icon: 'pi pi-check-circle', color: 'var(--foto-ok)' },
  denied: { icon: 'pi pi-times-circle', color: 'var(--foto-danger)' },
  notAsked: { icon: 'pi pi-question-circle', color: 'var(--foto-pending)' },
  unknown: { icon: 'pi pi-minus-circle', color: 'var(--foto-muted)' },
};

// `version` steigt, wenn die gewählte Einwilligungsart wechselt — dann muss
// auch eine unveränderte Person neu bewertet werden. Der Modus zählt mit:
// dieselbe Kennung meint in der anderen Liste jemand anderen.
watch(
  [(): number => props.idPerson, (): typeof mode.modus => mode.modus, consent.version],
  async ([id, modus]) => {
    if (!consent.isReady.value) {
      await consent.init().catch(() => undefined);
    }
    status.value = await consent
      .getStatus(id as number, modus as typeof mode.modus)
      .catch(() => 'unknown' as const);
  },
  { immediate: true }
);
</script>

<template>
  <i
    :class="ICONS[status].icon"
    :style="{ color: ICONS[status].color }"
    :title="consent.describe(status)"
    :aria-label="consent.describe(status)"
  />
</template>
