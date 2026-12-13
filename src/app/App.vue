<script setup lang="ts">
import { RouterView } from 'vue-router';
import Toast from 'primevue/toast';
import ConfirmDialog from 'primevue/confirmdialog';
</script>

<template>
  <RouterView />
  <Toast />
  <ConfirmDialog />
</template>

<!--
  Globale Basis-Styles (color-scheme, Schrift, Scrollbars, Reset) liegen
  zentral in app/styles/theme.css. Hier bewusst keine `color-scheme: light`
  mehr – die erzwang den Light-Modus und verhinderte echtes Dark Mode.
-->
