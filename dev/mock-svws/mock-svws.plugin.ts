import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { handleMockRequest } from './handle-mock-request';
import { loadMockState } from './load-mock-state';
import type { MockResponse } from './mock-request.types';
import type { MockState } from './mock-state.types';

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(chunk as Buffer);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  return text === '' ? undefined : (JSON.parse(text) as unknown);
}

/** Wie der SVWS-Server: Schemaliste ohne Anmeldung, mit Kennzeichen für deaktivierte Schemata. */
function antworteSchemaListe(res: ServerResponse): void {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify([{ name: 'mockschule', isDefault: true, isDeactivated: false }]));
}

/** Beantwortet eine Anfrage an `/db/…`; alles andere geht an die nächste Middleware. */
async function antworte(
  state: MockState,
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://mock.invalid');
  if (!url.pathname.startsWith('/db/')) {
    next();
    return;
  }
  let body: unknown;
  try {
    body = await readBody(req);
  } catch {
    res.statusCode = 400;
    res.end('Der Körper der Anfrage ist kein gültiges JSON.');
    return;
  }
  let antwort: MockResponse;
  try {
    antwort = handleMockRequest(state, {
      method: req.method ?? 'GET',
      path: url.pathname,
      authorization: req.headers.authorization,
      body,
    });
  } catch (fehler) {
    // Nur Entwicklungswerkzeug: den Fehler offen nennen, statt ihn zu verschlucken.
    res.statusCode = 500;
    res.end(`Mock-SVWS: ${fehler instanceof Error ? fehler.message : String(fehler)}`);
    return;
  }
  res.statusCode = antwort.status;
  if (antwort.json !== undefined) {
    res.setHeader('Content-Type', 'application/json');
  }
  res.end(antwort.json === undefined ? (antwort.text ?? '') : JSON.stringify(antwort.json));
}

/**
 * Vite-Plugin mit einem Mock-SVWS aus Fantasiedaten — **nur für den Dev-Server im
 * Modus `mock`** (`npm run dev:mock`). Es beantwortet `/db/mockschule/…` im selben
 * Ursprung wie die App; `PATCH` ändert nur den Speicher. Außerhalb des Modus
 * `mock` tut es nichts, und `vite build` bindet es nie ein.
 */
export function mockSvws(): Plugin {
  return {
    name: 'mock-svws',
    apply: 'serve',
    configureServer(server): void {
      if (server.config.mode !== 'mock') {
        return;
      }
      const state = loadMockState(join(server.config.root, 'dev', 'mock-svws'));
      server.middlewares.use((req, res, next) => {
        if (new URL(req.url ?? '/', 'http://mock.invalid').pathname === '/config/db/schemata') {
          antworteSchemaListe(res);
        } else {
          void antworte(state, req, res, next);
        }
      });
      server.config.logger.info('Mock-SVWS aktiv: Schema mockschule, Benutzer admin, Kennwort admin.');
    },
  };
}
