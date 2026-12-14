import { vi } from 'vitest';
import { SvwsHttpClient } from '@/shared/api/http/svws-http-client';

/** Eine Anfrage, die der Fake-Server erhalten hat. */
export interface FakeRequest {
  /** Methode und Pfad ohne `/db/<schema>`, z. B. `GET /lehrer/7/stammdaten`. */
  readonly key: string;
  readonly body: unknown;
}

/** Ein Fake-SVWS-Server: der Client dazu und die aufgezeichneten Anfragen. */
export interface FakeSvws {
  readonly client: () => SvwsHttpClient;
  readonly requests: FakeRequest[];
}

/** Antwort einer Route: Wert (wird als JSON geliefert), `Response` oder `undefined` für `204`. */
type RouteResult = unknown;

const PREFIX = 'https://svws.test/db/schule';

/**
 * Baut einen echten {@link SvwsHttpClient} gegen einen Fake-Server, damit die
 * API-Wrapper samt URL-Bau, Prüffunktion und Fehlerabbildung getestet werden.
 *
 * @param routes - je `METHODE /pfad` (ohne `/db/schule`) die Antwort oder eine Funktion
 *   `(body) => Antwort`; unbekannte Routen antworten mit `404`
 */
export function fakeSvws(
  routes: Readonly<Record<string, RouteResult | ((body: unknown) => RouteResult)>>
): FakeSvws {
  const requests: FakeRequest[] = [];
  const fetchFn = vi.fn<typeof fetch>((input, init) => {
    const url = String(input);
    const key = `${init?.method ?? 'GET'} ${url.startsWith(PREFIX) ? url.slice(PREFIX.length) : url}`;
    const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    requests.push({ key, body });
    if (!(key in routes)) {
      return Promise.resolve(new Response('', { status: 404 }));
    }
    const route = routes[key];
    const result = typeof route === 'function' ? (route as (body: unknown) => RouteResult)(body) : route;
    if (result instanceof Response) {
      return Promise.resolve(result);
    }
    return Promise.resolve(
      result === undefined ? new Response(null, { status: 204 }) : Response.json(result)
    );
  });
  const client = new SvwsHttpClient(
    { baseUrl: 'https://svws.test/', schema: 'schule', username: 'admin', password: 'geheim' },
    fetchFn
  );
  return { client: () => client, requests };
}
