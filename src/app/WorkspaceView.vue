<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import Splitter from 'primevue/splitter';
import SplitterPanel from 'primevue/splitterpanel';
import PersonListPanel from '@/features/person-list/components/PersonListPanel.vue';
import PhotoImportPanel from '@/features/photo-import/components/PhotoImportPanel.vue';
import ConnectionSettingsDialog from '@/features/settings/components/ConnectionSettingsDialog.vue';
import AboutDialog from '@/features/about/components/AboutDialog.vue';
import { useWorkspaceLogout } from './composables/useWorkspaceLogout';
import WorkspaceToolbar from './components/WorkspaceToolbar.vue';
import WorkspaceStatusBar from './components/WorkspaceStatusBar.vue';
import { useWorkspaceSettings } from './composables/useWorkspaceSettings';

const router = useRouter();
const logout = useWorkspaceLogout();
const { targetSize, onSaved: onSettingsSaved } = useWorkspaceSettings();

const showSettings = ref(false);
const showAbout = ref(false);

function onLogout(): void {
  logout();
  void router.push({ name: 'login' });
}
</script>

<template>
  <!-- Arbeitsbereich: links die Personenliste, rechts der Foto-Bereich. -->
  <div class="workspace">
    <WorkspaceToolbar
      @open-settings="showSettings = true"
      @open-about="showAbout = true"
      @logout="onLogout"
    />

    <Splitter class="main">
      <SplitterPanel :size="42" :min-size="25" class="panel">
        <PersonListPanel :target-size="targetSize" />
      </SplitterPanel>
      <SplitterPanel :size="58" :min-size="30" class="panel">
        <PhotoImportPanel :target-size="targetSize" />
      </SplitterPanel>
    </Splitter>

    <WorkspaceStatusBar />

    <ConnectionSettingsDialog v-model:visible="showSettings" @saved="onSettingsSaved" />
    <AboutDialog v-model:visible="showAbout" />
  </div>
</template>

<style scoped>
.workspace {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.main {
  flex: 1;
  min-height: 0;
  border: none;
}
.panel {
  padding: 0.6rem;
  overflow: hidden;
}
</style>
