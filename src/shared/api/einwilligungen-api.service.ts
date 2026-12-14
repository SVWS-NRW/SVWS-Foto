import { SVWS_OPERATIONS as OPS } from './http/svws-operations';
import type { SvwsHttpClient } from './http/svws-http-client';
import { svwsConnection } from './svws-connection.service';
import { isEinwilligungsart } from './types/einwilligungsart.guard';
import { guards } from './types/guards';
import { isLehrerEinwilligung } from './types/lehrer-einwilligung.guard';
import { isSchuelerEinwilligung } from './types/schueler-einwilligung.guard';
import type { Einwilligungsart, PersonEinwilligung } from '@/shared/types/domain.types';

const artenListe = guards.listOf(isEinwilligungsart);
const schuelerListe = guards.listOf(isSchuelerEinwilligung);
const lehrerListe = guards.listOf(isLehrerEinwilligung);

/** Zugriff auf Einwilligungsarten und die Einwilligungen einzelner Personen. */
export class EinwilligungenApiService {
  constructor(private readonly client: () => SvwsHttpClient = () => svwsConnection.requireClient()) {}

  /** Lädt den Katalog aller Einwilligungsarten der Schule. */
  async getEinwilligungsarten(): Promise<Einwilligungsart[]> {
    const roh = await this.client().request(OPS.einwilligungsarten, {}, guards.array);
    return artenListe(roh).map((art) => ({
      id: art.id,
      bezeichnung: art.bezeichnung ?? '',
      schluessel: art.schluessel ?? '',
      idPersonTyp: art.idPersonTyp ?? null,
    }));
  }

  /**
   * Lädt alle Einwilligungen eines Schülers.
   *
   * @param idSchueler - interne Schüler-ID
   */
  async getEinwilligungenSchueler(idSchueler: number): Promise<PersonEinwilligung[]> {
    const roh = await this.client().request(OPS.einwilligungenSchueler, { idSchueler }, guards.array);
    return schuelerListe(roh).map((entry) => ({
      idPerson: entry.idSchueler ?? idSchueler,
      idEinwilligungsart: entry.idEinwilligungsart,
      status: entry.status === true,
      abgefragt: entry.abgefragt === true,
    }));
  }

  /**
   * Lädt alle Einwilligungen einer Lehrkraft.
   *
   * @param idLehrer - interne Lehrer-ID
   * @remarks Eigener Endpunkt mit eigenen Feldnamen (`istZugestimmt`,
   *          `istAbgefragt`); hier werden sie auf dieselbe Form wie beim
   *          Schüler abgebildet.
   */
  async getEinwilligungenLehrer(idLehrer: number): Promise<PersonEinwilligung[]> {
    const roh = await this.client().request(OPS.einwilligungenLehrer, { idLehrer }, guards.array);
    return lehrerListe(roh).map((entry) => ({
      idPerson: entry.idLehrer ?? idLehrer,
      idEinwilligungsart: entry.idEinwilligungsart,
      status: entry.istZugestimmt === true,
      abgefragt: entry.istAbgefragt === true,
    }));
  }
}
