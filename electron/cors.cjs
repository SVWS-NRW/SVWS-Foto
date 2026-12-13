'use strict';

/**
 * CORS-Korrektur für Anfragen an den SVWS-Server.
 *
 * Der Server antwortet mit `Access-Control-Allow-Origin: *` zusammen mit
 * `Access-Control-Allow-Credentials: true` — laut CORS-Spezifikation ungültig,
 * der Renderer verwirft die Antwort. Hier wird der Platzhalter durch die
 * tatsächliche Origin der Anfrage ersetzt und der Preflight beantwortet.
 *
 * Betroffen sind nur http(s)-Anfragen der eigenen Oberfläche (Origin = `appOrigin`)
 * an eine fremde Origin; alles andere (lokale Dateien, Same-Origin, fremde Seiten) bleibt unberührt.
 */

/** Liest einen Header unabhängig von der Schreibweise. */
function getHeader(headers, name) {
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name);
  return key === undefined ? undefined : headers[key];
}

/** Setzt einen Header unabhängig von der Schreibweise des Namens neu. */
function setHeader(headers, name, value) {
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === name) delete headers[key];
  }
  headers[name] = [value];
}

/**
 * `true`, wenn die Anfrage von der eigenen Oberfläche (`appOrigin`) ausgeht und eine
 * fremde http(s)-Origin anspricht. Nur dann wird die Antwort korrigiert.
 */
function shouldRewrite(url, origin, appOrigin) {
  if (origin !== appOrigin) return false;
  try {
    const target = new URL(url);
    return (target.protocol === 'http:' || target.protocol === 'https:') && target.origin !== origin;
  } catch {
    return false;
  }
}

/**
 * Hängt die CORS-Korrektur an eine Electron-Session.
 * @param {Electron.Session} ses Session des Hauptfensters
 * @param {string} appOrigin Origin der eigenen Oberfläche (`'null'` bei `file://`, sonst Dev-URL-Origin)
 */
function installCorsFix(ses, appOrigin) {
  /** Merkt Origin- und Preflight-Header je Anfrage-ID (Antworten enthalten sie nicht). */
  const requests = new Map();

  ses.webRequest.onBeforeSendHeaders((details, callback) => {
    const origin = getHeader(details.requestHeaders, 'origin');
    if (origin !== undefined && shouldRewrite(details.url, origin, appOrigin)) {
      requests.set(details.id, {
        origin,
        method: getHeader(details.requestHeaders, 'access-control-request-method'),
        headers: getHeader(details.requestHeaders, 'access-control-request-headers'),
      });
    }
    callback({ requestHeaders: details.requestHeaders });
  });

  ses.webRequest.onHeadersReceived((details, callback) => {
    const request = requests.get(details.id);
    requests.delete(details.id);
    if (request === undefined) {
      callback({});
      return;
    }
    const responseHeaders = { ...details.responseHeaders };
    setHeader(responseHeaders, 'access-control-allow-origin', request.origin);
    setHeader(responseHeaders, 'access-control-allow-credentials', 'true');
    if (details.method === 'OPTIONS' && request.method !== undefined) {
      setHeader(responseHeaders, 'access-control-allow-methods', request.method);
      if (request.headers !== undefined) {
        setHeader(responseHeaders, 'access-control-allow-headers', request.headers);
      }
      setHeader(responseHeaders, 'access-control-max-age', '600');
      callback({ responseHeaders, statusLine: 'HTTP/1.1 204 No Content' });
      return;
    }
    callback({ responseHeaders });
  });

  ses.webRequest.onErrorOccurred((details) => requests.delete(details.id));
}

module.exports = { installCorsFix, shouldRewrite };
