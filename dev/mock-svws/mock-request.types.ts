/** Eine Anfrage an den Mock, unabhängig vom HTTP-Server. */
export interface MockRequest {
  readonly method: string;
  /** Pfad samt Präfix `/db/<schema>`, ohne Query. */
  readonly path: string;
  readonly authorization: string | undefined;
  /** Bereits gelesener JSON-Körper, `undefined` ohne Körper. */
  readonly body: unknown;
}

/** Antwort des Mock: Statuscode plus JSON- oder Textkörper. */
export interface MockResponse {
  readonly status: number;
  readonly json?: unknown;
  readonly text?: string;
}
