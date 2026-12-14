import { ref, type Ref } from 'vue';
import type { EinwilligungenApiService } from '@/shared/api/einwilligungen-api.service';
import type { Einwilligungsart, PersonModus } from '@/shared/types/domain.types';
import type { ConsentService, EinwilligungsartWahl } from '../services/consent.service';

/** Rückgabe von {@link useConsentCatalog}. */
export interface ConsentCatalog {
  /**
   * Die Foto-Einwilligungsart **je Personenkreis**: Der Katalog führt beide
   * Sorten, und die Art des einen Kreises am Badge des anderen auszuwerten
   * lieferte immer „kein Datensatz“.
   */
  readonly idFotoart: Ref<Record<PersonModus, number | null>>;
  readonly isReady: Ref<boolean>;
  /**
   * Lädt den Katalog einmalig. Parallele Aufrufe (jede Zeile hat ein Badge)
   * teilen sich denselben Ladevorgang.
   */
  init(): Promise<void>;
  /**
   * Übernimmt die auszuwertende Einwilligungsart.
   *
   * @returns `true`, wenn sie sich geändert hat — dann ist neu auszuwerten
   */
  changeSelection(next: EinwilligungsartWahl): boolean;
  /** Verwirft die Katalogauswertung; der nächste {@link init} lädt neu. */
  reset(): void;
}

/**
 * Hält den Einwilligungskatalog und die daraus ermittelte Foto-Einwilligungsart
 * je Personenkreis.
 *
 * @param api - Einwilligungs-Endpunkte
 * @param service - Auswertungslogik
 */
export function useConsentCatalog(api: EinwilligungenApiService, service: ConsentService): ConsentCatalog {
  const idFotoart = ref<Record<PersonModus, number | null>>({ schueler: null, lehrer: null });
  const isReady = ref(false);
  let wahl: EinwilligungsartWahl = 'auto';
  let laufend: Promise<void> | null = null;

  async function loadKinds(): Promise<void> {
    const arten: Einwilligungsart[] = await api.getEinwilligungsarten();
    // Ein Katalogabruf genügt für beide Kreise — getrennt wird erst danach.
    idFotoart.value = {
      schueler: service.resolveEinwilligungsart(arten, wahl, 'schueler')?.id ?? null,
      lehrer: service.resolveEinwilligungsart(arten, wahl, 'lehrer')?.id ?? null,
    };
    isReady.value = true;
  }

  return {
    idFotoart,
    isReady,
    async init(): Promise<void> {
      laufend ??= loadKinds();
      await laufend;
    },
    changeSelection(next: EinwilligungsartWahl): boolean {
      if (next === wahl) {
        return false;
      }
      wahl = next;
      return true;
    },
    reset(): void {
      laufend = null;
      isReady.value = false;
      idFotoart.value = { schueler: null, lehrer: null };
    },
  };
}
