// Gleicht die Operationen von SVWS Foto mit der OpenAPI-Beschreibung des SVWS-Servers ab.
//
//   node scripts/check-openapi.mjs [pfad-oder-url]
//
// Standard ist https://svws.release.svws-devops.de/openapi/server.json. Für jede Operation aus
// src/shared/api/http/svws-operations.ts muss `/db/{schema}<pfad>` mit der Methode existieren;
// Platzhalternamen dürfen abweichen, nur die Struktur zählt. Ausgegeben wird eine Tabelle
// Operation -> Pfad -> Request-/Response-Schema. Exit-Code 1, wenn eine Operation fehlt.
// Voraussetzung: Node >= 22.18 (liest die TypeScript-Datei per Type-Stripping ohne Schalter;
// siehe "engines").
// Läuft nur lokal (braucht Netz), nicht in der CI.
import { readFile } from 'node:fs/promises';

const DEFAULT_SOURCE = 'https://svws.release.svws-devops.de/openapi/server.json';
const SCHEMA_PREFIX = '/db/{schema}';
const OPERATIONS_FILE = new URL('../src/shared/api/http/svws-operations.ts', import.meta.url);

/** Lädt die OpenAPI-Beschreibung aus einer URL oder von der Platte. */
async function loadSpec(source) {
  if (/^https?:\/\//i.test(source)) {
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error(`${source}: HTTP ${response.status}`);
    }
    return response.json();
  }
  return JSON.parse(await readFile(source, 'utf8'));
}

/** Ersetzt Platzhalternamen durch `{}`, damit nur die Pfadstruktur verglichen wird. */
function normalize(path) {
  return path.replace(/\{[^}]+\}/g, '{}');
}

/** Kurzschreibweise eines Schemas, z. B. `SchuelerStammdaten[]` oder `int64[]`. */
function describeSchema(schema) {
  if (!schema) {
    return '-';
  }
  if (schema.$ref) {
    return schema.$ref.split('/').pop();
  }
  if (schema.type === 'array') {
    return `${describeSchema(schema.items)}[]`;
  }
  return schema.format ?? schema.type ?? '?';
}

/** Schema des JSON-Inhalts einer Anfrage oder Antwort. */
function jsonSchemaOf(content) {
  return describeSchema(content?.['application/json']?.schema);
}

/** Beschreibt die erste erfolgreiche Antwort: `200 Typ` oder `204 -`. */
function describeSuccess(responses) {
  const code = Object.keys(responses ?? {}).find((key) => key.startsWith('2'));
  return code === undefined ? '-' : `${code} ${jsonSchemaOf(responses[code].content)}`;
}

function matchOperation(spec, operation) {
  const wanted = normalize(SCHEMA_PREFIX + operation.path);
  const specPath = Object.keys(spec.paths).find((candidate) => normalize(candidate) === wanted);
  const method = operation.method.toLowerCase();
  const entry = specPath === undefined ? undefined : spec.paths[specPath][method];
  return { specPath, entry };
}

async function main() {
  const source = process.argv[2] ?? DEFAULT_SOURCE;
  const { SVWS_OPERATIONS } = await import(OPERATIONS_FILE.href);
  const spec = await loadSpec(source);
  console.log(`Spezifikation: ${source} (SVWS ${spec.info?.version ?? '?'})\n`);

  const missing = [];
  const rows = [];
  for (const [key, operation] of Object.entries(SVWS_OPERATIONS)) {
    const { specPath, entry } = matchOperation(spec, operation);
    if (entry === undefined) {
      missing.push(`${operation.method} ${operation.path}`);
      rows.push([key, `${operation.method} ${operation.path}`, 'FEHLT', '', '']);
      continue;
    }
    rows.push([
      key,
      `${operation.method} ${specPath}`,
      jsonSchemaOf(entry.requestBody?.content),
      describeSuccess(entry.responses),
      specPath.replace(SCHEMA_PREFIX, '') === operation.path ? '' : 'Platzhalter anders benannt',
    ]);
  }

  console.table(
    rows.map(([operation, path, request, response, note]) => ({
      operation,
      path,
      request,
      response,
      hinweis: note,
    }))
  );
  if (missing.length > 0) {
    console.error(`\nFehlende Operationen:\n  ${missing.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`\nAlle ${rows.length} Operationen sind in der Spezifikation vorhanden.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(2);
});
