import { createApp } from 'vue';
import { createPinia } from 'pinia';
import 'primeicons/primeicons.css';
// Desktop-Theme (Dark Mode, native Scrollbars, Abstände) – nach den Icons,
// damit unsere Regeln Vorrang haben.
import './styles/theme.css';
import App from './App.vue';
import { router } from './router';
import { installPrimeVue } from './plugins/primevue';
import { personApi } from '@/shared/api/person-api.provider';
import { LehrerApiService } from '@/shared/api/lehrer-api.service';
import { SchuelerApiService } from '@/shared/api/schueler-api.service';
import { usePersonModeStore } from '@/stores/person-mode.store';

/**
 * Den Fotozugriff an den gewählten Personenkreis binden — aus demselben Grund
 * hier und nicht im Wrapper: Der Wrapper darf den Store nicht kennen.
 *
 * Ausgewertet wird bei **jedem** Aufruf neu (siehe `personApi`), damit ein
 * Moduswechsel sofort wirkt und keine früher erzeugte Composable auf dem alten
 * Personenkreis weiterarbeitet.
 */
const schuelerApi = new SchuelerApiService();
const lehrerApi = new LehrerApiService();
personApi.setSelector(() => (usePersonModeStore().isTeacherMode ? lehrerApi : schuelerApi));

const app = createApp(App);
app.use(createPinia());
installPrimeVue(app);
app.use(router);
app.mount('#app');
