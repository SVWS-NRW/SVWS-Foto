import { ref, watch, onScopeDispose, type Ref } from 'vue';

/**
 * Spiegelt eine Quelle zeitverzögert — z. B. für die Freitextsuche, damit die
 * clientseitige Filterung nicht bei jedem Tastendruck neu läuft.
 *
 * @param source - beobachtete Quelle
 * @param delayMs - Verzögerung in Millisekunden
 * @returns ein Ref, das dem Quellwert nach `delayMs` ohne Änderung folgt
 */
export function useDebouncedValue<T>(source: Ref<T>, delayMs = 250): Ref<T> {
  const debounced = ref(source.value) as Ref<T>;
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(source, (value) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      debounced.value = value;
    }, delayMs);
  });

  onScopeDispose(() => clearTimeout(timer));

  return debounced;
}
