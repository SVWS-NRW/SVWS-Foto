import { SVWS_OPERATIONS as OPS } from './http/svws-operations';
import type { SvwsHttpClient } from './http/svws-http-client';
import { svwsConnection } from './svws-connection.service';
import { guards } from './types/guards';
import { isSchuleStammdaten } from './types/schule-stammdaten.guard';
import { isSchuljahresabschnitt } from './types/schuljahresabschnitt.guard';
import type { Schuljahresabschnitt } from '@/shared/types/domain.types';

/** Stammdaten der Schule: Bezeichnung, Schulnummer und Schuljahresabschnitte. */
export interface SchuleInfo {
  readonly bezeichnung: string;
  /**
   * Die Schulnummer, oder `undefined`, wenn die Schule keine führt.
   *
   * **Ohne führende Null** — die SVWS-API
   * führt `schulNr` als `int64`, eine solche kann darin nicht überleben.
   */
  readonly schulnummer?: string;
  /** ID des aktuell aktiven Schuljahresabschnitts. */
  readonly idAktuellerAbschnitt: number;
  readonly abschnitte: readonly Schuljahresabschnitt[];
}

const abschnittListe = guards.listOf(isSchuljahresabschnitt);

/** Liefert Schulstammdaten inkl. der Schuljahresabschnitte. */
export class SchuleApiService {
  constructor(private readonly client: () => SvwsHttpClient = () => svwsConnection.requireClient()) {}

  /**
   * Lädt Schulbezeichnung, aktiven Schuljahresabschnitt und alle Abschnitte.
   *
   * @remarks Wird direkt nach dem Login benötigt, da alle Auswahllisten
   *          abschnittsbezogen sind.
   */
  async getSchuleInfo(): Promise<SchuleInfo> {
    const daten = await this.client().request(OPS.schuleStammdaten, {}, isSchuleStammdaten);
    return {
      bezeichnung: daten.bezeichnung1 ?? '',
      ...(daten.schulNr === undefined ? {} : { schulnummer: String(daten.schulNr) }),
      idAktuellerAbschnitt: daten.idSchuljahresabschnitt ?? 0,
      abschnitte: abschnittListe(daten.abschnitte).map((abschnitt) => ({
        id: abschnitt.id,
        schuljahr: abschnitt.schuljahr ?? 0,
        abschnitt: abschnitt.abschnitt ?? 0,
      })),
    };
  }
}
