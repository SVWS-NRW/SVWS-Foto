import { createApp, type App } from 'vue';
import { createPinia } from 'pinia';

/** Rückgabe von {@link withSetup}: das Composable-Ergebnis und die App zum Aufräumen. */
export interface WithSetupResult<T> {
  readonly result: T;
  readonly app: App;
}

/**
 * Führt ein Composable innerhalb eines gültigen Vue-Setup-Kontexts aus, damit
 * `onScopeDispose`, `inject` und ein frischer Pinia funktionieren
 * (`withSetup`-Helper für Composable-Tests).
 *
 * @param composable - Fabrik, die das zu testende Composable aufruft
 * @returns das Ergebnis des Composables und die zugehörige App-Instanz
 */
export function withSetup<T>(composable: () => T): WithSetupResult<T> {
  let result!: T;
  const app = createApp({
    setup() {
      result = composable();
      return (): null => null;
    },
  });
  app.use(createPinia());
  app.mount(document.createElement('div'));
  return { result, app };
}
