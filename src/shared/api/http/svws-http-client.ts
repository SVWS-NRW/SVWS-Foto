import { buildUrl } from './build-url';
import { SvwsApiError } from './svws-api-error';
import { describeOperation, type SvwsOperation } from './describe-operation';

/** Zugangsdaten zu einem SVWS-Server und seinem Schema. */
export interface SvwsCredentials {
  readonly baseUrl: string;
  readonly schema: string;
  readonly username: string;
  readonly password: string;
}

/** Prüffunktion, die Fremddaten auf einen Typ verengt. */
export type TypeGuard<T> = (value: unknown) => value is T;

type Params = Readonly<Record<string, string | number>>;

const MAX_DETAIL_LENGTH = 500;

/**
 * Basic-Kopf, UTF-8-fest: `btoa` allein verträgt keine Umlaute im Kennwort.
 * Siehe docs/adr/0005.
 */
function basicAuth(username: string, password: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(`${username}:${password}`)) {
    binary += String.fromCharCode(byte);
  }
  return `Basic ${btoa(binary)}`;
}

/**
 * Liest die Begründung einer fehlgeschlagenen Antwort, gekürzt.
 *
 * Der Rumpf einer 400 nennt als Einziges das beanstandete Attribut; ein
 * Lesefehler bleibt folgenlos. Siehe docs/adr/0005.
 */
async function readDetail(response: Response): Promise<string | undefined> {
  try {
    const text = (await response.text()).trim();
    return text === '' ? undefined : text.slice(0, MAX_DETAIL_LENGTH);
  } catch {
    return undefined;
  }
}

/**
 * Schlanker Client für die SVWS-REST-Schnittstelle auf Basis von `fetch`.
 *
 * Kennt Adresse, Schema und Anmeldung, aber keine Fachlichkeit; die liegt in
 * den API-Wrappern.
 */
export class SvwsHttpClient {
  constructor(
    private readonly credentials: SvwsCredentials,
    // `globalThis.fetch` erst beim Aufruf nachschlagen, nicht beim Anlegen des
    // Clients: So greifen Test-Stubs (`vi.stubGlobal`) und ein später
    // ersetztes `fetch` auch bei einem bereits bestehenden Client, und ein
    // gebundenes `fetch` wirft kein „Illegal invocation“.
    private readonly fetchFn: typeof fetch = (input, init) => globalThis.fetch(input, init)
  ) {}

  /**
   * Führt eine Operation aus und prüft die JSON-Antwort mit `guard`.
   *
   * @throws {SvwsApiError} bei Netzwerkfehler, Status außerhalb 2xx, leerer oder
   *   ungültiger Antwort oder wenn `guard` die Antwort ablehnt
   */
  async request<T>(op: SvwsOperation, params: Params, guard: TypeGuard<T>, body?: unknown): Promise<T> {
    const response = await this.execute(op, params, body);
    const data = await this.readJson(op, response);
    if (!guard(data)) {
      throw new SvwsApiError(
        describeOperation(op),
        response.status,
        'Die Antwort des Servers hat nicht die erwartete Form.'
      );
    }
    return data;
  }

  /**
   * Führt eine Operation ohne Antwortkörper aus (z. B. `PATCH` mit 204).
   *
   * Jede 2xx-Antwort gilt als Erfolg, ein eventuell vorhandener Körper wird ignoriert.
   * Der Lehrer-PATCH antwortet mit 200 und leerem Rumpf, der Schüler-PATCH mit 204;
   * nur „204 ist leer“ anzunehmen meldete gespeicherte Fotos als Fehler.
   * Siehe docs/adr/0005.
   */
  async send(op: SvwsOperation, params: Params, body: unknown): Promise<void> {
    await this.execute(op, params, body);
  }

  private async execute(op: SvwsOperation, params: Params, body: unknown): Promise<Response> {
    const name = describeOperation(op);
    const { baseUrl, schema, username, password } = this.credentials;
    const headers: Record<string, string> = {
      Authorization: basicAuth(username, password),
      Accept: 'application/json',
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    let response: Response;
    try {
      response = await this.fetchFn(buildUrl(baseUrl, schema, op.path, params), {
        method: op.method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : String(cause);
      throw new SvwsApiError(name, null, `Keine Verbindung zum Server (${reason}).`);
    }
    if (!response.ok) {
      throw new SvwsApiError(
        name,
        response.status,
        `Der Server antwortete mit ${response.status}.`,
        await readDetail(response)
      );
    }
    return response;
  }

  /**
   * Liest den JSON-Körper. Ein leerer Körper ergibt `undefined` und scheitert
   * damit am Guard; ein nicht leerer, aber ungültiger Körper (z. B. eine
   * HTML-Fehlerseite eines vorgeschalteten Servers) wird als Fehler gemeldet,
   * nicht als rohe `SyntaxError`. Siehe docs/adr/0005.
   */
  private async readJson(op: SvwsOperation, response: Response): Promise<unknown> {
    const text = (await response.text()).trim();
    if (text === '') {
      return undefined;
    }
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new SvwsApiError(describeOperation(op), response.status, 'Die Antwort ist kein gültiges JSON.');
    }
  }
}
