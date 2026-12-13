/** HTTP-Methoden, die SVWS Foto gegenüber dem SVWS-Server verwendet. */
export type HttpMethod = 'GET' | 'POST' | 'PATCH';

/** Eine Operation der SVWS-REST-Schnittstelle. */
export interface SvwsOperation {
  readonly method: HttpMethod;
  /** Pfad mit `{platzhaltern}`, ohne den Präfix `/db/{schema}`. */
  readonly path: string;
}

/** Formatiert eine Operation für Fehlermeldungen, z. B. `GET /schueler/{id}/stammdaten`. */
export function describeOperation(op: SvwsOperation): string {
  return `${op.method} ${op.path}`;
}
