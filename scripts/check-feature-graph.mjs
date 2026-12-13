#!/usr/bin/env node
/**
 * Prüft den Abhängigkeitsgraphen von `src/` auf Zyklen und Schichtverstöße.
 *
 * Knoten: jedes Feature (`src/features/<name>`), jede Store-Datei
 * (`src/stores/<datei>`) und `src/shared` als Ganzes. Kanten: statische und
 * dynamische Importe aus Produktionsdateien (`*.ts`, `*.vue`; Tests zählen nicht).
 *
 * Fehler, wenn
 * - `src/stores/**` oder `src/shared/**` etwas aus `src/features/**` importiert,
 * - der Graph einen Zyklus aus mindestens zwei Knoten enthält.
 *
 * Aufruf: `npm run check:graph` (Exit-Code 1 bei Fehlern).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');

/** Alle Produktionsdateien unter `dir` (ohne Tests). */
function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(path);
    }
    return /\.(ts|vue)$/.test(entry.name) && !/\.spec\.ts$/.test(entry.name) ? [path] : [];
  });
}

/** Knotenname einer Datei unter `src/` oder `null` für alles andere (z. B. `app/`). */
export function nodeOf(file) {
  const parts = relative(src, file).split(sep);
  if (parts[0] === 'features' && parts.length > 2) {
    return `features/${parts[1]}`;
  }
  if (parts[0] === 'stores' && parts.length === 2) {
    return `stores/${parts[1].replace(/\.(ts|vue)$/, '')}`;
  }
  if (parts[0] === 'shared') {
    return 'shared';
  }
  return null;
}

/** Löst einen Import-Bezeichner zu einem Pfad unter `src/` auf (oder `null` für Pakete). */
function resolveSpecifier(fromFile, specifier) {
  if (specifier.startsWith('@/')) {
    return join(src, specifier.slice(2));
  }
  if (specifier.startsWith('.')) {
    return resolve(dirname(fromFile), specifier);
  }
  return null;
}

const IMPORT = /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g;

/** Zielknoten eines Imports oder `null` (Paket, `app/`, derselbe Knoten). */
function targetNode(file, from, specifier) {
  const target = resolveSpecifier(file, specifier);
  const to = target === null ? null : nodeOf(target);
  return to === from ? null : to;
}

/** Baut die Kanten zwischen Knoten; je Kante merkt sie sich einen Beleg-Import. */
function buildGraph(files) {
  const edges = new Map();
  for (const file of files) {
    const from = nodeOf(file);
    const targets = edges.get(from) ?? new Map();
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
      const to = from === null ? null : targetNode(file, from, specifier);
      if (to !== null) {
        targets.set(to, `${relative(root, file)} → ${specifier}`);
      }
    }
    if (from !== null && targets.size > 0) {
      edges.set(from, targets);
    }
  }
  return edges;
}

/** Stark zusammenhängende Komponenten (Tarjan) mit mehr als einem Knoten. */
export function findCycles(edges) {
  const nodes = new Set([...edges.keys(), ...[...edges.values()].flatMap((m) => [...m.keys()])]);
  const index = new Map();
  const low = new Map();
  const stack = [];
  const onStack = new Set();
  const cycles = [];
  let counter = 0;

  function visit(node) {
    index.set(node, counter);
    low.set(node, counter);
    counter += 1;
    stack.push(node);
    onStack.add(node);
    for (const next of edges.get(node)?.keys() ?? []) {
      if (!index.has(next)) {
        visit(next);
        low.set(node, Math.min(low.get(node), low.get(next)));
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node), index.get(next)));
      }
    }
    if (low.get(node) === index.get(node)) {
      const component = [];
      let member;
      do {
        member = stack.pop();
        onStack.delete(member);
        component.push(member);
      } while (member !== node);
      if (component.length > 1) cycles.push(component.sort());
    }
  }

  for (const node of nodes) {
    if (!index.has(node)) visit(node);
  }
  return cycles;
}

function main() {
  const edges = buildGraph(sourceFiles(src));
  const violations = [...edges.entries()].flatMap(([from, targets]) =>
    from.startsWith('features/')
      ? []
      : [...targets.entries()].filter(([to]) => to.startsWith('features/')).map(([, via]) => via)
  );
  const cycles = findCycles(edges);

  violations.forEach((via) => console.error(`Schichtverstoß (stores/shared → features): ${via}`));
  cycles.forEach((cycle) => console.error(`Zyklus: ${cycle.join(' ↔ ')}`));

  const nodeCount = new Set([...edges.keys(), ...[...edges.values()].flatMap((m) => [...m.keys()])]).size;
  console.log(`${nodeCount} Knoten, ${violations.length} Schichtverstöße, ${cycles.length} Zyklen.`);
  process.exitCode = violations.length > 0 || cycles.length > 0 ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
