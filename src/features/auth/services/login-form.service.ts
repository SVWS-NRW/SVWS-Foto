/** Die Felder der Anmeldemaske, an die ein gemerktes Kennwort gebunden ist. */
export interface ConnectionFields {
  readonly baseUrl: string;
  readonly schema: string;
  readonly username: string;
}

/** Hostnamen, bei denen `http://` den Rechner nicht verlässt (Entwicklung, Mock). */
const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Prüfungen der Anmeldemaske, die nicht in die Komponente gehören.
 *
 * Der SVWS-Server erwartet bei jeder Anfrage Basic Auth; das Kennwort geht
 * also bei jedem Abruf mit. Die Maske warnt deshalb vor `http://` und gibt
 * ein gemerktes Kennwort nur an die Verbindung weiter, zu der es gehört.
 */
export class LoginFormService {
  /**
   * Ob die Adresse unverschlüsselt (`http://`) zu einem fremden Rechner führt.
   *
   * @param baseUrl - Eingabe im Feld „Serveradresse“
   * @returns `true` bei `http://` mit einem anderen Ziel als dem eigenen Rechner
   */
  isUnencrypted(baseUrl: string): boolean {
    const trimmed = baseUrl.trim();
    if (!/^http:\/\//i.test(trimmed)) {
      return false;
    }
    try {
      return !LOOPBACK_HOSTS.has(new URL(trimmed).hostname);
    } catch {
      return false;
    }
  }

  /**
   * Ob die Maske noch dieselbe Verbindung zeigt — Leerzeichen, ein
   * abschließender Schrägstrich und die Schreibweise des Hosts zählen nicht.
   *
   * @param gemerkt - die Verbindung, zu der das Kennwort gehört
   * @param aktuell - die Eingaben der Maske
   */
  isSameConnection(gemerkt: ConnectionFields, aktuell: ConnectionFields): boolean {
    return (
      normalizeUrl(gemerkt.baseUrl) === normalizeUrl(aktuell.baseUrl) &&
      gemerkt.schema.trim() === aktuell.schema.trim() &&
      gemerkt.username.trim() === aktuell.username.trim()
    );
  }
}

function normalizeUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '').toLowerCase();
}
