<script setup lang="ts">
import Message from 'primevue/message';

defineProps<{
  /** Fehler beim Laden der Liste. */
  errorMessage: string | null;
  /** Fehler beim Bearbeiten des gespeicherten Fotos. */
  editErrorMessage: string | null;
  /** Wurde eingegrenzt (oder „Alle Schüler“ gewählt)? Im Lehrermodus immer `true`. */
  hasActiveFilter: boolean;
}>();
</script>

<template>
  <Message v-if="errorMessage" severity="error" :closable="false">{{ errorMessage }}</Message>
  <Message v-if="editErrorMessage" severity="error" :closable="false">
    {{ editErrorMessage }}
  </Message>
  <!-- Nur im Schülermodus: Die Sperre schützt vor dem teuren Fotostatus je
       Zeile. Im Lehrermodus gibt es sie nicht (siehe usePersonList). -->
  <Message v-else-if="!hasActiveFilter" severity="secondary" :closable="false">
    Bitte zuerst eingrenzen — über Jahrgang, Klasse, Kurs oder die Suche. Die vollständige Schülerliste wird
    nicht von selbst geladen, weil daran je Zeile ein Serverabruf hängt. Wer sie trotzdem braucht: Schalter
    <b>Alle Schüler</b>.
  </Message>
</template>
