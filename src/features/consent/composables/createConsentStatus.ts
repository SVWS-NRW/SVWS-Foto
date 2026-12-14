import { ref, type Ref } from 'vue';
import { EinwilligungenApiService } from '@/shared/api/einwilligungen-api.service';
import { ConsentService, type ConsentStatus, type EinwilligungsartWahl } from '../services/consent.service';
import { useConsentCache, type ConsentCache } from './useConsentCache';
import { useConsentCatalog, type ConsentCatalog } from './useConsentCatalog';

/** Rückgabe von {@link createConsentStatus}. */
export interface ConsentStatusState
  extends Pick<ConsentCatalog, 'idFotoart' | 'isReady' | 'init'>, Pick<ConsentCache, 'getStatus'> {
  /** Steigt bei jedem Zurücksetzen — die Badges hängen sich daran und werten neu aus. */
  readonly version: Ref<number>;
  /**
   * Setzt die auszuwertende Einwilligungsart. Ändert sie sich, werden Katalog
   * und Cache verworfen, damit die Badges neu bewerten.
   *
   * @param naechste - Wahl aus den Verbindungseinstellungen
   */
  setSelection(next: EinwilligungsartWahl): void;
  /** Verwirft Katalogauswertung und Cache; die Badges bewerten daraufhin neu. */
  reset(): void;
  /** Lesbare Beschreibung eines Status (Tooltip des Badges). */
  describe(status: ConsentStatus): string;
}

/**
 * Ermittelt den Foto-Einwilligungsstatus einzelner Personen — Schüler wie
 * Lehrkräfte.
 *
 * Welche Einwilligungsart „das Foto“ meint, ist **Einstellungssache**: der
 * SVWS-Server lässt die Arten frei definieren, jede Schule benennt sie anders.
 * Die Wahl wird von außen gesetzt ({@link ConsentStatusState.setSelection}) — bewusst
 * **nicht** hier aus den Einstellungen gelesen, denn sonst hinge das
 * Einwilligungs-Feature am Einstellungs-Feature und dieses (über den Dialog)
 * wieder am Einwilligungs-Feature. Diesen Zyklus löst die Anwendungsschicht
 * (`useWorkspaceSettings`) auf.
 *
 * @param api - Einwilligungs-Endpunkte
 * @param service - Auswertungslogik
 */
export function createConsentStatus(
  api: EinwilligungenApiService = new EinwilligungenApiService(),
  service: ConsentService = new ConsentService()
): ConsentStatusState {
  const catalog = useConsentCatalog(api, service);
  const cache = useConsentCache(api, service, catalog.idFotoart);
  const version = ref(0);

  function reset(): void {
    catalog.reset();
    cache.clear();
    version.value += 1;
  }

  return {
    idFotoart: catalog.idFotoart,
    isReady: catalog.isReady,
    version,
    init: catalog.init,
    getStatus: cache.getStatus,
    setSelection: (next): void => {
      if (catalog.changeSelection(next)) {
        reset();
      }
    },
    reset,
    describe: service.describe.bind(service),
  };
}
