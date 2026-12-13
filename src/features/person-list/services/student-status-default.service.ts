import type { SchuelerStatus } from '@/shared/types/domain.types';

/** Teilstring, über den der Status "Aktiv" im Katalog erkannt wird. */
const AKTIV_KENNUNG = 'aktiv';

/**
 * Die Vorbelegung des Status-Filters.
 *
 * Der Schüler-Status-Katalog kommt vom Server und hat keine feste ID für
 * "Aktiv"; erkannt wird der Eintrag deshalb an Kürzel oder Text.
 */
export class StudentStatusDefaultService {
  /**
   * Ermittelt den Standardfilter für den Status: den Eintrag "Aktiv".
   *
   * @param statusKatalog - Schüler-Status-Katalog des Servers
   * @returns die IDs des Aktiv-Status (leer, wenn nicht gefunden)
   */
  findDefaultStatusIds(statusKatalog: readonly SchuelerStatus[]): number[] {
    const aktiv = statusKatalog.find(
      (status) =>
        status.kuerzel.toLowerCase().includes(AKTIV_KENNUNG) ||
        status.text.toLowerCase().includes(AKTIV_KENNUNG)
    );
    return aktiv === undefined ? [] : [aktiv.id];
  }
}
