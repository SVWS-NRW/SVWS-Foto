<script setup lang="ts">
import { useSessionStore } from '@/stores/session.store';
import { useSchoolYearStore } from '@/stores/school-year.store';

const session = useSessionStore();
const schoolYear = useSchoolYearStore();
</script>

<template>
  <!-- Statusleiste am unteren Fensterrand: Kontext der Sitzung (Schule,
       Schreibrecht, Anmeldung), wie Desktop-Programme ihn dort zeigen. -->
  <footer class="statusbar">
    <span class="status-item status-school">{{ schoolYear.schulbezeichnung }}</span>
    <span class="spacer" />
    <span
      v-if="!session.canEditFotos"
      class="status-item readonly"
      title="Keine Schreibberechtigung für den gewählten Personenkreis"
    >
      <i class="pi pi-lock" /> Nur-Lese-Modus
    </span>
    <span class="status-item"><i class="pi pi-user" /> {{ session.anzeigename }}</span>
  </footer>
</template>

<style scoped>
/* Schmaler, getönter Streifen mit feiner Oberkante. */
.statusbar {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.15rem 0.6rem;
  min-height: 1.6rem;
  font-size: 0.78rem;
  color: var(--foto-muted);
  background: var(--foto-chrome-bg);
  border-top: 1px solid var(--foto-chrome-border);
}
.spacer {
  flex: 1;
  align-self: stretch;
}
.status-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  white-space: nowrap;
}
.status-item .pi {
  font-size: 0.72rem;
}
.readonly {
  color: var(--foto-warning);
}
</style>
