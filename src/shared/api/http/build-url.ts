/**
 * Baut die Adresse einer Operation: `<baseUrl>/db/<schema><path>`.
 *
 * Ein abschließender Slash der Basisadresse (auch mehrere) wird entfernt, ein
 * Pfadpräfix der Basisadresse bleibt erhalten. Schema und Parameterwerte
 * werden URL-kodiert, weil sie aus Eingaben stammen.
 *
 * @param baseUrl - Serveradresse, z. B. `https://svws.example:8443/`
 * @param schema - Datenbankschema (Mandant)
 * @param path - Pfad mit `{platzhaltern}`, ohne `/db/{schema}`
 * @param params - Werte für die Platzhalter
 * @throws {Error} wenn für einen Platzhalter kein Wert übergeben wurde
 */
export function buildUrl(
  baseUrl: string,
  schema: string,
  path: string,
  params: Readonly<Record<string, string | number>>
): string {
  const filled = path.replace(/\{([^}]+)\}/g, (_match, name: string) => {
    const value = params[name];
    if (value === undefined) {
      throw new Error(`Für den Platzhalter {${name}} in „${path}“ fehlt ein Wert.`);
    }
    return encodeURIComponent(String(value));
  });
  const root = baseUrl.replace(/\/+$/, '');
  const rest = filled.startsWith('/') ? filled : `/${filled}`;
  return `${root}/db/${encodeURIComponent(schema)}${rest}`;
}
