/**
 * Lädt die Liste der Datenbank-Schemata eines SVWS-Servers (best effort).
 *
 * `GET {Server}/config/db/schemata` ist ohne Anmeldung erreichbar. Jeder Fehler
 * (Netz, Status, ungültige Antwort, Abbruch) ergibt eine leere Liste — die Maske
 * bleibt dann beim Textfeld und zeigt keine Fehlermeldung.
 */
export class SchemaListService {
  constructor(
    // `globalThis.fetch` erst beim Aufruf nachschlagen, damit Test-Stubs greifen.
    private readonly fetchFn: typeof fetch = (input, init) => globalThis.fetch(input, init)
  ) {}

  /**
   * @param baseUrl - Eingabe im Feld „Serveradresse“; ohne Protokoll gilt `https://`
   * @param signal - bricht die Anfrage ab
   * @returns die Namen der aktiven Schemata, ohne Duplikate; leer bei jedem Fehler
   */
  async fetchNames(baseUrl: string, signal?: AbortSignal): Promise<string[]> {
    const origin = this.normalize(baseUrl);
    if (origin === null) {
      return [];
    }
    try {
      const response = await this.fetchFn(`${origin}/config/db/schemata`, {
        headers: { Accept: 'application/json' },
        signal: signal ?? null,
      });
      return response.ok ? this.extractNames((await response.json()) as unknown) : [];
    } catch {
      return [];
    }
  }

  /** Adresse ohne abschließenden Schrägstrich; `null`, wenn sie kein Ziel benennt. */
  private normalize(input: string): string | null {
    const trimmed = input.trim().replace(/\/+$/, '');
    if (trimmed === '' || /^https?:(\/\/)?$/i.test(trimmed)) {
      return null;
    }
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const url = new URL(withScheme);
      return url.hostname === '' ? null : withScheme;
    } catch {
      return null;
    }
  }

  /** Fremddaten: Deaktivierte, leere und doppelte Einträge fallen weg. */
  private extractNames(payload: unknown): string[] {
    if (!Array.isArray(payload)) {
      return [];
    }
    const names = (payload as unknown[])
      .filter((entry) => !(isRecord(entry) && entry.isDeactivated === true))
      .map((entry) => {
        if (typeof entry === 'string') return entry;
        if (isRecord(entry) && typeof entry.name === 'string') return entry.name;
        if (isRecord(entry) && typeof entry.schema === 'string') return entry.schema;
        return '';
      })
      .map((name) => name.trim())
      .filter((name) => name !== '');
    return [...new Set(names)];
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
