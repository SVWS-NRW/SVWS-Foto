<script setup lang="ts">
import { computed } from 'vue';

/** Fortschritt 0..100; wird auf das gültige Intervall begrenzt. */
const props = defineProps<{ value: number }>();

/** Auf 0..100 begrenzter, ganzzahliger Wert — zugleich die Füllbreite in Prozent. */
const percent = computed(() => Math.max(0, Math.min(100, Math.round(props.value))));

/**
 * Beschneidet die obenliegende Beschriftung exakt auf die Füllbreite.
 *
 * Beide Beschriftungen stehen deckungsgleich übereinander; sichtbar ist von
 * der oberen nur der Teil, über dem der Balken bereits liegt. Dadurch wechselt
 * die Schrift **mitten im Zeichen** die Farbe, sobald die Kante darüberläuft.
 */
const clipToFill = computed(() => `inset(0 ${100 - percent.value}% 0 0)`);
</script>

<template>
  <div class="stripe" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100">
    <div class="stripe__fill" :style="{ width: `${percent}%` }" />
    <!-- Untere Lage: die Schrift auf der noch leeren Spur. -->
    <span class="stripe__label">{{ percent }}%</span>
    <!-- Obere Lage: dieselbe Schrift in der Kontrastfarbe, beschnitten auf den
         bereits gefüllten Teil. `aria-hidden`, damit Hilfsmittel den Wert nicht
         doppelt vorlesen. -->
    <span class="stripe__label stripe__label--on-fill" :style="{ clipPath: clipToFill }" aria-hidden="true">
      {{ percent }}%
    </span>
  </div>
</template>

<style scoped>
.stripe {
  position: relative;
  width: 100%;
  height: 1.25rem;
  background: var(--app-border);
  border-radius: 4px;
  overflow: hidden;
}
.stripe__fill {
  height: 100%;
  background: var(--accent);
  transition: width 0.15s linear;
}
.stripe__label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  /* Auf der leeren Spur die normale Textfarbe — im Hellmodus dunkel, im
     Dunkelmodus ohnehin weiß. */
  color: var(--app-ink);
}
.stripe__label--on-fill {
  /* Auf dem Balken die Gegenfarbe zur Füllung. */
  color: var(--foto-accent-ink);
  /* Gleiche Dauer und Kurve wie die Füllbreite, damit Kante und Farbwechsel
     nicht auseinanderlaufen. */
  transition: clip-path 0.15s linear;
}
</style>
