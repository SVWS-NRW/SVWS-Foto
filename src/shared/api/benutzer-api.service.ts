import { SVWS_OPERATIONS as OPS } from './http/svws-operations';
import type { SvwsHttpClient } from './http/svws-http-client';
import { svwsConnection } from './svws-connection.service';
import { isBenutzerDaten } from './types/benutzer-daten.guard';
import { isBenutzerKompetenz } from './types/benutzer-kompetenz.guard';
import { isBenutzerKompetenzGruppe } from './types/benutzer-kompetenzgruppe.guard';
import { guards } from './types/guards';
import type { AngemeldeterBenutzer } from '@/shared/types/domain.types';

/** Ein Eintrag des Benutzerkompetenz-Katalogs samt seiner Gruppenzuordnung. */
export interface BenutzerKompetenz {
  readonly id: number;
  readonly idGruppe: number;
  readonly bezeichnung: string;
}

/** Eine Gruppe des Benutzerkompetenz-Katalogs, z. B. „Schüler Individualdaten“. */
export interface BenutzerKompetenzGruppe {
  readonly id: number;
  readonly bezeichnung: string;
}

const kompetenzListe = guards.listOf(isBenutzerKompetenz);
const gruppenListe = guards.listOf(isBenutzerKompetenzGruppe);
const kompetenzIds = guards.listOf(guards.number);

/** Liefert die Daten des per Basic Auth angemeldeten Benutzers inkl. Kompetenzen. */
export class BenutzerApiService {
  constructor(private readonly client: () => SvwsHttpClient = () => svwsConnection.requireClient()) {}

  /** Lädt den serverseitigen Katalog aller Benutzerkompetenzen. */
  async getKompetenzKatalog(): Promise<BenutzerKompetenz[]> {
    const roh = await this.client().request(OPS.kompetenzen, {}, guards.array);
    return kompetenzListe(roh).map((entry) => ({
      id: entry.id,
      idGruppe: entry.gruppe_id ?? 0,
      bezeichnung: entry.bezeichnung ?? '',
    }));
  }

  /** Lädt den serverseitigen Katalog der Benutzerkompetenz-Gruppen. */
  async getKompetenzGruppen(): Promise<BenutzerKompetenzGruppe[]> {
    const roh = await this.client().request(OPS.kompetenzgruppen, {}, guards.array);
    return gruppenListe(roh).map((gruppe) => ({ id: gruppe.id, bezeichnung: gruppe.bezeichnung ?? '' }));
  }

  /**
   * Lädt die Daten des angemeldeten Benutzers.
   *
   * Ein erfolgreicher Aufruf beweist zugleich, dass die Zugangsdaten gültig
   * sind — der SVWS-Server antwortet sonst mit `401`.
   *
   * @throws {SvwsApiError} mit Status 401 bei falschen Zugangsdaten
   */
  async getAngemeldetenBenutzer(): Promise<AngemeldeterBenutzer> {
    const daten = await this.client().request(OPS.benutzerAngemeldet, {}, isBenutzerDaten);
    // Der Abruf selbst ist die Anmeldeprüfung: gelingt er, existiert der Benutzer,
    // auch wenn die Kennung fehlt.
    return {
      id: daten.id ?? 0,
      anzeigename: daten.anzeigename ?? '',
      istAdmin: daten.istAdmin === true,
      kompetenzen: kompetenzIds(daten.kompetenzen),
    };
  }
}
