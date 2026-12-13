import { SVWS_OPERATIONS } from '../../src/shared/api/http/svws-operations';
import { HANDLERS, MOCK_LOGIN } from './mock-handlers';
import type { MockRequest, MockResponse } from './mock-request.types';
import type { MockState } from './mock-state.types';

type OperationKey = keyof typeof SVWS_OPERATIONS;

interface Route {
  readonly method: string;
  readonly pattern: RegExp;
  readonly names: readonly string[];
  readonly key: OperationKey;
}

/** Wandelt `/schueler/{idSchueler}/stammdaten` in einen Ausdruck mit benannten Platzhaltern. */
function toRoute(key: OperationKey): Route {
  const { method, path } = SVWS_OPERATIONS[key];
  const names: string[] = [];
  const source = path.replace(/\{([^}]+)\}/g, (_match, name: string) => {
    names.push(name);
    return '([^/]+)';
  });
  return { method, pattern: new RegExp(`^${source}$`), names, key };
}

const ROUTES: readonly Route[] = (Object.keys(SVWS_OPERATIONS) as OperationKey[]).map(toRoute);

/** Prüft den Basic-Kopf (UTF-8) gegen den festen Fantasie-Zugang. */
function isAuthorized(authorization: string | undefined): boolean {
  if (authorization === undefined || !authorization.startsWith('Basic ')) {
    return false;
  }
  const decoded = Buffer.from(authorization.slice(6), 'base64').toString('utf8');
  return decoded === `${MOCK_LOGIN.username}:${MOCK_LOGIN.password}`;
}

/**
 * Beantwortet eine Anfrage an `/db/<schema>/…` wie der SVWS-Server.
 *
 * @param state - veränderlicher Zustand (nur die Fotos ändern sich)
 * @param request - Anfrage ohne HTTP-Bezug
 */
export function handleMockRequest(state: MockState, request: MockRequest): MockResponse {
  const match = /^\/db\/([^/]+)(\/.*)$/.exec(request.path);
  if (match === null || decodeURIComponent(match[1] ?? '') !== MOCK_LOGIN.schema) {
    return { status: 404, text: 'Unbekanntes Schema.' };
  }
  if (!isAuthorized(request.authorization)) {
    return { status: 401, text: 'Anmeldung erforderlich.' };
  }
  const rest = match[2] ?? '/';
  for (const route of ROUTES) {
    const treffer = route.method === request.method ? route.pattern.exec(rest) : null;
    if (treffer !== null) {
      const params = Object.fromEntries(
        route.names.map((name, index) => [name, decodeURIComponent(treffer[index + 1] ?? '')])
      );
      return HANDLERS[route.key](state, params, request.body);
    }
  }
  return { status: 404, text: 'Diese Operation kennt der Mock nicht.' };
}
