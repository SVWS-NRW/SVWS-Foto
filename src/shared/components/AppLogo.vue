<script setup lang="ts">
/**
 * Bildmarke von SVWS Foto als Inline-SVG — bewusst ohne externe Datei, damit
 * sie in jeder Größe scharf bleibt und dem Theme folgt.
 *
 * Motiv: ein Porträt im Rahmen (das Arbeitsgut des Moduls) mit dem
 * SVWS-Aufwärtspfeil als Abzeichen — das Modul überträgt Porträts **in** den
 * SVWS-Server. Der Pfeil zitiert die Dachmarke, das Porträt sagt, um welches
 * Modul es sich handelt.
 *
 * Die Farbe ist der Akzent `--accent` der SVWS-Apps (ADR 0017, siehe
 * app/styles/theme.css).
 */
withDefaults(defineProps<{ size?: number }>(), { size: 26 });
</script>

<template>
  <svg class="app-logo" :width="size" :height="size" viewBox="0 0 32 32" role="img" aria-label="SVWS Foto">
    <!-- Rahmen: gerundetes Quadrat in der Hausfarbe. -->
    <rect x="1.5" y="1.5" width="29" height="29" rx="7" fill="var(--accent)" />
    <!-- Porträt: Kopf und Schultern, nach links gerückt, damit rechts oben
         Platz für das Abzeichen bleibt. -->
    <circle cx="13.5" cy="13.5" r="4.6" fill="#fff" />
    <path d="M5.2 27.4c0-4.9 3.7-7.9 8.3-7.9s8.3 3 8.3 7.9Z" fill="#fff" />
    <!-- Abzeichen: weißer Kreis mit dem SVWS-Aufwärtspfeil. Der Rahmen in der
         Hausfarbe trennt das Abzeichen sichtbar vom Porträt. -->
    <circle cx="23.8" cy="9" r="5.4" fill="#fff" stroke="var(--accent)" stroke-width="1.8" />
    <path
      d="M23.8 5.6 27.2 9h-1.8v3.2h-3.2V9h-1.8Z"
      fill="var(--accent)"
      stroke="var(--accent)"
      stroke-width="0.9"
      stroke-linejoin="round"
    />
  </svg>
</template>

<style scoped>
.app-logo {
  flex: none;
  display: block;
}
</style>
