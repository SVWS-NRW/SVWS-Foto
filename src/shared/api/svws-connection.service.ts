import { SvwsHttpClient } from './http/svws-http-client';

/** Verbindungsdaten zu einer SVWS-Server-Instanz inkl. Datenbankschema. */
export interface SvwsConnection {
  /** Basis-URL, z. B. `https://svws.schule.nrw:443`; ein abschließender Slash ist erlaubt. */
  readonly baseUrl: string;
  /** Datenbankschema (Mandant), z. B. `gymabc`. */
  readonly schema: string;
  readonly username: string;
  readonly password: string;
  /**
   * Wunsch des Anwenders, ein selbstsigniertes TLS-Zertifikat zu akzeptieren.
   *
   * Der HTTP-Client wertet das Feld nicht aus: Im Browser entscheidet der
   * Browser, in Electron stellt die Hülle die Ausnahme je Herkunft ein
   * (`setTrustSelfSigned`).
   */
  readonly trustSelfSigned?: boolean;
}

/**
 * Hält den {@link SvwsHttpClient} der laufenden Sitzung.
 *
 * Der Client bindet die Zugangsdaten unveränderlich; die App braucht dagegen
 * einen Lebenszyklus (anmelden, abmelden). Diese Klasse ist die einzige Stelle,
 * die einen Client erzeugt.
 *
 * Ausschließlich die Wrapper-Services unter `shared/api/` verwenden sie.
 */
export class SvwsConnectionService {
  private client: SvwsHttpClient | null = null;

  /** Hinterlegt die aktive Verbindung; danach sind Anfragen möglich. */
  configure(connection: SvwsConnection): void {
    this.client = new SvwsHttpClient({
      baseUrl: connection.baseUrl,
      schema: connection.schema,
      username: connection.username,
      password: connection.password,
    });
  }

  /** Verwirft die Verbindung (Logout). */
  reset(): void {
    this.client = null;
  }

  /**
   * Der Client der laufenden Sitzung.
   *
   * @throws {Error} wenn noch keine Verbindung konfiguriert wurde
   */
  requireClient(): SvwsHttpClient {
    if (this.client === null) {
      throw new Error('Es besteht keine SVWS-Verbindung. Zuerst configure() aufrufen.');
    }
    return this.client;
  }
}

/** Prozessweit genutzter Verbindungshalter; wird beim Login konfiguriert. */
export const svwsConnection = new SvwsConnectionService();
