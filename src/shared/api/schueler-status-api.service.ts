import { SVWS_OPERATIONS as OPS } from './http/svws-operations';
import type { SvwsHttpClient } from './http/svws-http-client';
import { svwsConnection } from './svws-connection.service';
import { guards } from './types/guards';
import { isSchuelerStatus } from './types/schueler-status.guard';
import type { SchuelerStatus } from '@/shared/types/domain.types';

const statusListe = guards.listOf(isSchuelerStatus);

/** Liefert den Schüler-Status-Katalog (Status-Dropdown, Default „Aktiv“). */
export class SchuelerStatusApiService {
  constructor(private readonly client: () => SvwsHttpClient = () => svwsConnection.requireClient()) {}

  /** Lädt alle Statuswerte (Aktiv, Abgänger, Ehemalige, ...). */
  async getStatusKatalog(): Promise<SchuelerStatus[]> {
    const roh = await this.client().request(OPS.schuelerStatusKatalog, {}, guards.array);
    return statusListe(roh).map((entry) => ({
      id: entry.id,
      kuerzel: entry.kuerzel ?? '',
      text: entry.text ?? '',
    }));
  }
}
