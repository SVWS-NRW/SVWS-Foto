import { createConsentStatus, type ConsentStatusState } from './createConsentStatus';

/**
 * Gemeinsame Instanz der Anwendung. Jede Zeile der Personenliste zeigt ein
 * Badge; ohne geteilte Instanz lüde jede Zeile den Katalog erneut und hielte
 * einen eigenen Cache.
 */
let shared: ConsentStatusState | null = null;

/** Liefert die gemeinsame {@link createConsentStatus}-Instanz. */
export function useConsentStatus(): ConsentStatusState {
  shared ??= createConsentStatus();
  return shared;
}
