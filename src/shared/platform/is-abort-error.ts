/** Erkennt den Abbruch eines Browser-Dialogs (`AbortError`) — kein Fehler. */
export function isAbortError(cause: unknown): boolean {
  return cause instanceof DOMException && cause.name === 'AbortError';
}
