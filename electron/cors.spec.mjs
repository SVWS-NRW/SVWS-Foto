// @vitest-environment node
import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';

const { installCorsFix, shouldRewrite } = createRequire(import.meta.url)('./cors.cjs');

const APP = 'null';

describe('shouldRewrite', () => {
  it('korrigiert Anfragen der eigenen Oberfläche an einen fremden https-Server', () => {
    expect(shouldRewrite('https://svws.example.org/db/x', APP, APP)).toBe(true);
  });

  it('korrigiert auch http mit Port', () => {
    expect(shouldRewrite('http://192.168.1.5:8443/db/x', APP, APP)).toBe(true);
  });

  it('lässt Anfragen anderer Origins unberührt', () => {
    expect(shouldRewrite('https://svws.example.org/db/x', 'https://fremd.example', APP)).toBe(false);
  });

  it('lässt Same-Origin-Anfragen unberührt', () => {
    const dev = 'http://localhost:1420';
    expect(shouldRewrite('http://localhost:1420/src/main.ts', dev, dev)).toBe(false);
  });

  it('lässt andere Schemata und unlesbare URLs unberührt', () => {
    expect(shouldRewrite('file:///C:/app/index.html', APP, APP)).toBe(false);
    expect(shouldRewrite('kein url', APP, APP)).toBe(false);
  });
});

/** Attrappe einer Electron-Session, die die registrierten Hooks festhält. */
function fakeSession() {
  const hooks = {};
  const webRequest = {
    onBeforeSendHeaders: (fn) => (hooks.before = fn),
    onHeadersReceived: (fn) => (hooks.received = fn),
    onErrorOccurred: (fn) => (hooks.error = fn),
  };
  return { hooks, session: { webRequest } };
}

describe('installCorsFix', () => {
  it('ersetzt den Platzhalter durch die Origin der Anfrage', () => {
    const { hooks, session } = fakeSession();
    installCorsFix(session, APP);
    hooks.before({ id: 1, url: 'https://svws.example.org/db', requestHeaders: { Origin: APP } }, vi.fn());

    const callback = vi.fn();
    hooks.received(
      { id: 1, method: 'GET', responseHeaders: { 'Access-Control-Allow-Origin': ['*'] } },
      callback
    );

    expect(callback).toHaveBeenCalledWith({
      responseHeaders: {
        'access-control-allow-origin': [APP],
        'access-control-allow-credentials': ['true'],
      },
    });
  });

  it('beantwortet den Preflight mit 204 und den angefragten Methoden und Headern', () => {
    const { hooks, session } = fakeSession();
    installCorsFix(session, APP);
    const requestHeaders = {
      origin: APP,
      'Access-Control-Request-Method': 'PATCH',
      'Access-Control-Request-Headers': 'authorization,content-type',
    };
    hooks.before({ id: 2, url: 'https://svws.example.org/db', requestHeaders }, vi.fn());

    const callback = vi.fn();
    hooks.received({ id: 2, method: 'OPTIONS', responseHeaders: {} }, callback);

    const [{ responseHeaders, statusLine }] = callback.mock.calls[0];
    expect(statusLine).toBe('HTTP/1.1 204 No Content');
    expect(responseHeaders['access-control-allow-methods']).toEqual(['PATCH']);
    expect(responseHeaders['access-control-allow-headers']).toEqual(['authorization,content-type']);
  });

  it('lässt fremde Antworten unverändert', () => {
    const { hooks, session } = fakeSession();
    installCorsFix(session, APP);
    hooks.before({ id: 3, url: 'https://svws.example.org/db', requestHeaders: {} }, vi.fn());

    const callback = vi.fn();
    hooks.received({ id: 3, method: 'GET', responseHeaders: {} }, callback);

    expect(callback).toHaveBeenCalledWith({});
  });
});
