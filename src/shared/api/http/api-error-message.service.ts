import { SvwsApiError } from './svws-api-error';

const FALLBACK = 'Es ist ein unbekannter Fehler aufgetreten.';
const NO_CONNECTION =
  'Der SVWS-Server ist nicht erreichbar. Bitte Serveradresse, Netzwerk und Zertifikat prüfen.';
const UNEXPECTED =
  'Der SVWS-Server hat unerwartet geantwortet. Bitte Serveradresse und Version (mindestens 1.5.1) prüfen.';

const BY_STATUS: Readonly<Record<number, string>> = {
  400: 'Die Anfrage an den SVWS-Server war fehlerhaft aufgebaut.',
  401: 'Anmeldung fehlgeschlagen: Benutzername oder Kennwort ist falsch.',
  403:
    'Keine Berechtigung. Benötigt wird die Kompetenz „Schüler-Individualdaten ändern“ ' +
    '(SCHUELER_INDIVIDUALDATEN_AENDERN).',
  404: 'Die angeforderten Daten wurden auf dem SVWS-Server nicht gefunden.',
  409: 'Der Server hat die Änderung abgelehnt, da eine Rahmenbedingung verletzt wurde.',
};

/** Status, bei denen die Begründung des Servers in die Meldung übernommen wird. */
const DETAIL_STATUS: ReadonlySet<number> = new Set([400, 409]);

/**
 * Meldung für Fehler, die nicht vom SVWS-Zugriff stammen (Kamera verweigert,
 * Datei nicht lesbar …): die allgemeine Meldung samt Ursache, sonst wüsste der
 * Anwender nicht, was schiefging.
 */
function localMessage(error: unknown): string {
  return error instanceof Error && error.message !== '' ? `${FALLBACK} (${error.message})` : FALLBACK;
}

/**
 * Übersetzt einen {@link SvwsApiError} in eine deutsche, für Anwender
 * verständliche Meldung. Einzige Stelle, die Statuscodes fachlich deutet.
 */
export class ApiErrorMessageService {
  /**
   * Liefert die Anwendermeldung zu einem beliebigen Fehlerwert. Fehler, die kein
   * {@link SvwsApiError} sind, bekommen die Ursache in Klammern angehängt.
   *
   * Die Begründung des Servers (`SvwsApiError.detail`) wird **nur** bei
   * 400 und 409 angehängt: Dort nennt sie das beanstandete Attribut bzw. die verletzte
   * Rahmenbedingung. Bei allen anderen Status kann der Rumpf die HTML-Seite eines
   * vorgeschalteten Proxys sein und gehört nicht in die Oberfläche.
   */
  toMessage(error: unknown): string {
    if (!(error instanceof SvwsApiError)) {
      return localMessage(error);
    }
    const { status, detail } = error;
    if (status === null) {
      return NO_CONNECTION;
    }
    if (status >= 200 && status < 300) {
      return UNEXPECTED;
    }
    if (status >= 500) {
      return `Auf dem SVWS-Server ist ein unerwarteter Fehler aufgetreten (${status}).`;
    }
    const base = BY_STATUS[status] ?? `Der SVWS-Server meldet einen Fehler (${status}).`;
    if (!DETAIL_STATUS.has(status) || detail === undefined) {
      return base;
    }
    return `${base} — Der Server meldet: ${detail}`;
  }
}
