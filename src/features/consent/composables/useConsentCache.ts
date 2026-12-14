import type { Ref } from 'vue';
import type { EinwilligungenApiService } from '@/shared/api/einwilligungen-api.service';
import type { PersonModus } from '@/shared/types/domain.types';
import type { ConsentService, ConsentStatus } from '../services/consent.service';

/** Rückgabe von {@link useConsentCache}. */
export interface ConsentCache {
  /**
   * Ermittelt den Foto-Einwilligungsstatus einer Person (mit Cache).
   *
   * @param idPerson - interne SVWS-ID
   * @param modus - Personenkreis, dem die Kennung gehört
   */
  getStatus(idPerson: number, modus?: PersonModus): Promise<ConsentStatus>;
  /** Verwirft alle zwischengespeicherten Status. */
  clear(): void;
}

/**
 * Fragt den Einwilligungsstatus einzelner Personen ab und merkt ihn sich —
 * getrennt je Personenkreis, denn dieselbe Zahl bedeutet in beiden Listen
 * etwas anderes.
 *
 * @param api - Einwilligungs-Endpunkte
 * @param service - Auswertungslogik
 * @param idFotoart - die auszuwertende Einwilligungsart je Personenkreis
 */
export function useConsentCache(
  api: EinwilligungenApiService,
  service: ConsentService,
  idFotoart: Ref<Record<PersonModus, number | null>>
): ConsentCache {
  const cache: Record<PersonModus, Map<number, ConsentStatus>> = {
    schueler: new Map(),
    lehrer: new Map(),
  };

  return {
    async getStatus(idPerson: number, modus: PersonModus = 'schueler'): Promise<ConsentStatus> {
      const cached = cache[modus].get(idPerson);
      if (cached !== undefined) {
        return cached;
      }
      const einwilligungen =
        modus === 'lehrer'
          ? await api.getEinwilligungenLehrer(idPerson)
          : await api.getEinwilligungenSchueler(idPerson);
      const status = service.getStatus(einwilligungen, idFotoart.value[modus]);
      cache[modus].set(idPerson, status);
      return status;
    },
    clear(): void {
      cache.schueler.clear();
      cache.lehrer.clear();
    },
  };
}
