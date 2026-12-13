<script setup lang="ts">
/**
 * Zeigt in der Schülerliste an, dass dieser Zeile in der laufenden Sitzung ein
 * Foto zugeordnet (Haken) oder ein gespeichertes Foto zum Entkoppeln
 * vorgemerkt (Minus) wurde.
 *
 * Eigenes Inline-SVG statt eines Symbols aus der Icon-Schrift: Das Motiv
 * (Porträt im Rahmen, daneben das Zeichen) gehört zur Formensprache der
 * Bildmarke ({@link AppLogo}) und benennt genau die Sache, um die es geht —
 * ein Foto an einer Person.
 *
 * Rahmen und Zeichen stehen **nebeneinander** statt übereinander: So kann das
 * Zeichen kräftig ausfallen, ohne dass es mit den Linien des Rahmens
 * verschwimmt — bei 16 px entscheidet der Abstand über die Lesbarkeit.
 */
withDefaults(
  defineProps<{
    /** `assigned` = Foto zugeordnet, `decoupled` = Foto wird beim Übertragen gelöscht. */
    state: 'assigned' | 'decoupled';
    title?: string;
  }>(),
  { title: '' }
);
</script>

<template>
  <svg
    class="assignment-mark"
    :class="`assignment-mark--${state}`"
    viewBox="0 0 20 16"
    width="20"
    height="16"
    role="img"
    :aria-label="title"
  >
    <title v-if="title">{{ title }}</title>
    <!-- Porträt im Rahmen, gedämpft: der Gegenstand, um den es geht. -->
    <g class="assignment-mark__portrait">
      <rect
        x="0.8"
        y="2.2"
        width="7.4"
        height="11.6"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.2"
      />
      <circle cx="4.5" cy="6.2" r="1.35" fill="currentColor" />
      <path
        d="M2.5 11.4c0-1.4 0.9-2.2 2-2.2s2 0.8 2 2.2"
        fill="none"
        stroke="currentColor"
        stroke-width="1.2"
        stroke-linecap="round"
      />
    </g>
    <!-- Das Zeichen rechts daneben, kräftig und farbig: der Zustand. -->
    <path
      v-if="state === 'assigned'"
      class="assignment-mark__badge"
      d="M10.8 9.2l2.4 2.8 5.4-6.4"
      fill="none"
      stroke="currentColor"
      stroke-width="2.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      v-else
      class="assignment-mark__badge"
      d="M11 8.2h7.6"
      fill="none"
      stroke="currentColor"
      stroke-width="2.6"
      stroke-linecap="round"
    />
  </svg>
</template>

<style scoped>
.assignment-mark {
  display: inline-block;
  flex: none;
  vertical-align: middle;
}
/* Der Rahmen tritt zurück, damit das Zeichen die Aussage trägt. */
.assignment-mark__portrait {
  color: var(--foto-muted);
  opacity: 0.7;
}
.assignment-mark--assigned .assignment-mark__badge {
  color: var(--foto-ok-ink);
}
.assignment-mark--decoupled .assignment-mark__badge {
  color: var(--foto-danger);
}
</style>
