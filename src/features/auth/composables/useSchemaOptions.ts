import { computed, onBeforeUnmount, ref, watch, type ComputedRef, type Ref } from 'vue';
import { getElectronBridge } from '@/shared/platform/platform';
import { SchemaListService } from '../services/schema-list.service';

/** Wartezeit nach der letzten Eingabe, bevor der Server gefragt wird. */
const DEBOUNCE_MS = 600;
/** Wert der Auswahl „Andere (manuell eingeben) …“. */
export const MANUAL_OPTION = '__manual__';

/** Rückgabe von {@link useSchemaOptions}. */
export interface SchemaOptions {
  /** Die Schemata des Servers; leer, solange keine Liste vorliegt. */
  readonly options: Ref<string[]>;
  /** Ob das Textfeld statt (oder neben) der Auswahl erscheint. */
  readonly showTextInput: ComputedRef<boolean>;
  /** Wert für das `<select>`: das gewählte Schema oder {@link MANUAL_OPTION}. */
  readonly selectValue: ComputedRef<string>;
  /** Verarbeitet die Wahl im `<select>`. */
  select(value: string): void;
}

/** Gibt in der Desktop-App das Zertifikat des Servers frei, bevor wir ihn fragen. */
async function applyTrust(address: string, isTrusted: boolean): Promise<void> {
  const bridge = getElectronBridge();
  if (bridge === null) return;
  try {
    const origin = new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`).origin;
    await bridge.setTrustSelfSigned(origin, isTrusted);
  } catch {
    /* Ungültige Adresse oder Brücke weg: der Abruf scheitert dann still. */
  }
}

/** Lädt die Liste entprellt nach; jede neue Anfrage bricht die laufende ab. */
function useDebouncedLoad(
  inputs: { baseUrl: () => string; trustSelfSigned: () => boolean; schema: () => string },
  service: SchemaListService,
  state: { options: Ref<string[]>; manualMode: Ref<boolean> }
): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;

  async function load(address: string, signal: AbortSignal): Promise<void> {
    await applyTrust(address, inputs.trustSelfSigned());
    const names = await service.fetchNames(address, signal);
    if (signal.aborted) return;
    state.options.value = names;
    const value = inputs.schema().trim();
    state.manualMode.value = names.length > 0 && value !== '' && !names.includes(value);
  }

  function cancel(): void {
    clearTimeout(timer);
    controller?.abort();
  }

  function schedule(): void {
    cancel();
    state.options.value = [];
    state.manualMode.value = false;
    const address = inputs.baseUrl().trim();
    if (address === '') return;
    timer = setTimeout(() => {
      controller = new AbortController();
      void load(address, controller.signal);
    }, DEBOUNCE_MS);
  }

  watch(() => [inputs.baseUrl(), inputs.trustSelfSigned()], schedule, { immediate: true });
  onBeforeUnmount(cancel);
}

/**
 * Schemaauswahl der Anmeldemaske.
 *
 * Fragt den Server (entprellt) nach seinen Schemata, sobald Adresse oder
 * Zertifikatsoption sich ändern; ein laufender Abruf wird dabei abgebrochen.
 * Liefert der Server keine Liste, bleibt es beim Textfeld. Ein vorbelegtes
 * Schema, das die Liste nicht enthält, schaltet auf manuelle Eingabe um,
 * ohne den Wert zu verlieren.
 *
 * @param baseUrl - aktuelle Serveradresse der Maske
 * @param trustSelfSigned - ob dem Zertifikat des Servers vertraut wird
 * @param schema - aktuell eingetragenes Schema
 * @param setSchema - schreibt ein gewähltes Schema in die Maske
 */
export function useSchemaOptions(
  baseUrl: () => string,
  trustSelfSigned: () => boolean,
  schema: () => string,
  setSchema: (value: string) => void,
  service: SchemaListService = new SchemaListService()
): SchemaOptions {
  const options = ref<string[]>([]);
  const manualMode = ref(false);
  useDebouncedLoad({ baseUrl, trustSelfSigned, schema }, service, { options, manualMode });

  return {
    options,
    showTextInput: computed(() => options.value.length === 0 || manualMode.value),
    selectValue: computed(() => (manualMode.value ? MANUAL_OPTION : schema())),
    select: (value: string): void => {
      manualMode.value = value === MANUAL_OPTION;
      setSchema(manualMode.value ? '' : value);
    },
  };
}
