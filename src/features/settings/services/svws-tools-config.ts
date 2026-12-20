/**
 * Vorbelegung durch die SVWS-Tools (SVWS-Tools ADR 002).
 *
 * Wird SVWS Foto als Teil der SVWS-Tools ausgeliefert, bindet `index.html` die optionale Datei
 * `../start/svws-tools-config.js` ein. Sie setzt `window.SVWS_TOOLS_CONFIG = { serverUrl, schema }`.
 * Die Werte gelten vor gespeicherten; was der Anwender in der Maske ändert, gilt für die Anmeldung. Zugangsdaten
 * enthält die Datei nie. Fehlt sie, gibt es keine Vorbelegung.
 */
export interface SvwsToolsConfig {
  /** Adresse des SVWS-Servers, nur `http:` oder `https:`. */
  readonly serverUrl: string | null;
  /** Standard-Schema; `null`, wenn keins vorgegeben ist. */
  readonly schema: string | null;
}

/** Zulässige Zeichen eines Schemanamens, wie in den SVWS-Tools geprüft. */
const SCHEMA_PATTERN = /^[A-Za-z0-9_.-]+$/;

type ToolsScope = { SVWS_TOOLS_CONFIG?: unknown };

/** Übernimmt nur eine `http(s)`-Adresse ohne Parameter und Fragment; sonst `null`. */
function parseServerUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  try {
    const url = new URL(raw.trim());
    const isHttp = url.protocol === 'https:' || url.protocol === 'http:';
    return isHttp && url.search === '' && url.hash === '' ? url.href.replace(/\/$/, '') : null;
  } catch {
    return null;
  }
}

/** Übernimmt ein Schema nur, wenn es den zulässigen Zeichen entspricht; sonst `null`. */
function parseSchema(raw: unknown): string | null {
  return typeof raw === 'string' && SCHEMA_PATTERN.test(raw.trim()) ? raw.trim() : null;
}

/**
 * Liest die Vorbelegung der SVWS-Tools. Fremddaten: Ungültige oder fehlende Werte ergeben `null`.
 *
 * @param scope - globales Objekt mit `SVWS_TOOLS_CONFIG`; Vorgabe ist `globalThis`
 */
export function readSvwsToolsConfig(scope: ToolsScope = globalThis as ToolsScope): SvwsToolsConfig {
  const raw = scope.SVWS_TOOLS_CONFIG;
  if (typeof raw !== 'object' || raw === null) return { serverUrl: null, schema: null };
  const { serverUrl, schema } = raw as Record<string, unknown>;
  return { serverUrl: parseServerUrl(serverUrl), schema: parseSchema(schema) };
}
