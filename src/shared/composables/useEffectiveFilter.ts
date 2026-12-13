import { computed, type ComputedRef } from 'vue';
import { useDebouncedValue } from './useDebouncedValue';

/** Was jeder Listenfilter mitbringt, damit die Suche entprellt werden kann. */
export interface SearchableFilter {
  readonly suchtext: string;
}

/**
 * Der tatsächlich wirksame Filter — mit dem **entprellten** Suchtext. Alles
 * Weitere hängt daran, damit während des Tippens nicht kurzzeitig der ganze
 * Bestand erscheint und die Zeilen nicht bei jedem Tastendruck neu entstehen.
 *
 * @param filter - der eingestellte Filter (Suchtext unverzögert)
 * @param delayMs - Verzögerung des Suchtexts in Millisekunden
 * @returns der Filter, dessen Suchtext dem eingestellten nach `delayMs` folgt;
 *          alle übrigen Felder folgen sofort
 */
export function useEffectiveFilter<F extends SearchableFilter>(
  filter: ComputedRef<F>,
  delayMs = 250
): ComputedRef<F> {
  const debouncedSuchtext = useDebouncedValue(
    computed(() => filter.value.suchtext),
    delayMs
  );
  return computed<F>(() => ({ ...filter.value, suchtext: debouncedSuchtext.value }));
}
