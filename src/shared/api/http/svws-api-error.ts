/**
 * Fehler eines SVWS-Zugriffs.
 *
 * `status` ist `null`, wenn keine Antwort zustande kam (Netzwerk, Zertifikat).
 */
export class SvwsApiError extends Error {
  /**
   * @param operation - Operation im Format `GET /schueler/{id}/stammdaten`
   * @param status - HTTP-Status der Antwort oder `null` ohne Antwort
   * @param message - technische Beschreibung
   * @param detail - gekürzte Begründung aus dem Antwortrumpf des Servers
   */
  constructor(
    readonly operation: string,
    readonly status: number | null,
    message: string,
    readonly detail?: string
  ) {
    super(`${operation}: ${message}`);
    this.name = 'SvwsApiError';
  }
}
