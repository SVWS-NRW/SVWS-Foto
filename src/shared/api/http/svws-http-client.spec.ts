import { describe, expect, it, vi } from 'vitest';
import { SvwsApiError } from './svws-api-error';
import { SvwsHttpClient, type SvwsCredentials, type TypeGuard } from './svws-http-client';
import type { SvwsOperation } from './describe-operation';

const CREDENTIALS: SvwsCredentials = {
  baseUrl: 'https://svws.example/',
  schema: 'schule',
  username: 'Admin',
  password: 'Kennwört',
};
const GET_OP: SvwsOperation = { method: 'GET', path: '/schueler/{id}/stammdaten' };
const PATCH_OP: SvwsOperation = { method: 'PATCH', path: '/schueler/{id}/stammdaten' };
const isName = (v: unknown): v is { name: string } =>
  typeof v === 'object' && v !== null && typeof (v as { name?: unknown }).name === 'string';

function clientWith(response: Response | Error): {
  fetchFn: ReturnType<typeof vi.fn<typeof fetch>>;
  client: SvwsHttpClient;
} {
  const fetchFn = vi.fn<typeof fetch>(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response)
  );
  return { fetchFn, client: new SvwsHttpClient(CREDENTIALS, fetchFn) };
}

async function failureOf(promise: Promise<unknown>): Promise<SvwsApiError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(SvwsApiError);
    return error as SvwsApiError;
  }
  throw new Error('Fehler erwartet');
}

describe('SvwsHttpClient.request', () => {
  it('sendet URL, Basic-Auth (UTF-8) und Accept, ohne Content-Type bei GET', async () => {
    const { fetchFn, client } = clientWith(Response.json({ name: 'Bea' }));
    await expect(client.request(GET_OP, { id: 7 }, isName)).resolves.toEqual({ name: 'Bea' });
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    const expected = Buffer.from('Admin:Kennwört', 'utf8').toString('base64');
    expect(url).toBe('https://svws.example/db/schule/schueler/7/stammdaten');
    expect(init.method).toBe('GET');
    expect(init.headers).toEqual({ Authorization: `Basic ${expected}`, Accept: 'application/json' });
    expect(init.body).toBeUndefined();
  });

  it('setzt bei Body Content-Type und serialisiert als JSON', async () => {
    const { fetchFn, client } = clientWith(Response.json({ name: 'x' }));
    await client.request({ method: 'POST', path: '/x' }, {}, isName, { a: 1 });
    const init = fetchFn.mock.calls[0]?.[1] as RequestInit;
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' });
    expect(init.body).toBe('{"a":1}');
  });

  it('wirft SvwsApiError mit Operation, wenn der Guard scheitert', async () => {
    const { client } = clientWith(Response.json({ foo: 1 }));
    const error = await failureOf(client.request(GET_OP, { id: 7 }, isName));
    expect(error.operation).toBe('GET /schueler/{id}/stammdaten');
    expect(error.status).toBe(200);
  });

  it('wirft bei leerer 2xx-Antwort, wenn eine Antwort erwartet wird', async () => {
    const { client } = clientWith(new Response(null, { status: 204 }));
    const guard: TypeGuard<string> = (v): v is string => typeof v === 'string';
    expect((await failureOf(client.request(GET_OP, { id: 1 }, guard))).status).toBe(204);
  });

  it('meldet nicht-JSON-Antworten als SvwsApiError', async () => {
    const { client } = clientWith(new Response('<html>', { status: 200 }));
    const error = await failureOf(client.request(GET_OP, { id: 1 }, isName));
    expect(error.message).toContain('kein gültiges JSON');
  });

  it('meldet Status und gekürzte Begründung bei Fehlerstatus', async () => {
    const { client } = clientWith(new Response('x'.repeat(900), { status: 400 }));
    const error = await failureOf(client.request(GET_OP, { id: 1 }, isName));
    expect(error.status).toBe(400);
    expect(error.detail).toHaveLength(500);
  });

  it('meldet Netzwerkfehler mit status null', async () => {
    const { client } = clientWith(new TypeError('Failed to fetch'));
    const error = await failureOf(client.request(GET_OP, { id: 1 }, isName));
    expect(error.status).toBeNull();
    expect(error.message).toContain('Failed to fetch');
  });

  it('meldet fehlende Parameter vor dem Netzwerkzugriff', async () => {
    const { fetchFn, client } = clientWith(Response.json({}));
    await expect(client.request(GET_OP, {}, isName)).rejects.toThrow(/\{id\}/);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('SvwsHttpClient.send', () => {
  it.each([
    [204, null],
    [200, ''],
  ])('behandelt %i mit leerem Körper als Erfolg', async (status, body) => {
    const { fetchFn, client } = clientWith(new Response(body, { status }));
    await expect(client.send(PATCH_OP, { id: 3 }, { x: 1 })).resolves.toBeUndefined();
    expect((fetchFn.mock.calls[0]?.[1] as RequestInit).method).toBe('PATCH');
  });

  it('wirft bei Fehlerstatus', async () => {
    const { client } = clientWith(new Response('', { status: 403 }));
    expect((await failureOf(client.send(PATCH_OP, { id: 3 }, {}))).status).toBe(403);
  });
});
