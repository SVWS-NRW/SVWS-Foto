import type { SvwsOperation } from './describe-operation';

/**
 * Alle Operationen, die SVWS Foto gegenüber dem SVWS-Server nutzt.
 *
 * Die Pfadplatzhalter tragen hier sprechende Namen; die Spezifikation nennt sie
 * teils anders (`{id}`, `{abschnitt}`). Maßgeblich ist die Reihenfolge, der
 * Abgleich `npm run check:openapi` vergleicht deshalb nur die Struktur.
 */
export const SVWS_OPERATIONS = {
  schuelerAuswahlliste: { method: 'GET', path: '/schueler/abschnitt/{idAbschnitt}/auswahlliste' },
  schuelerStammdaten: { method: 'GET', path: '/schueler/{idSchueler}/stammdaten' },
  schuelerStammdatenMehrere: { method: 'POST', path: '/schueler/stammdaten' },
  schuelerStammdatenAendern: { method: 'PATCH', path: '/schueler/{idSchueler}/stammdaten' },
  schuelerStammdatenAendernMehrere: { method: 'PATCH', path: '/schueler/stammdaten' },
  schuelerStatusKatalog: { method: 'GET', path: '/schule/schueler/status' },
  lehrerListe: { method: 'GET', path: '/lehrer' },
  lehrerStammdaten: { method: 'GET', path: '/lehrer/{idLehrer}/stammdaten' },
  /** Bündelabruf per `POST` mit ID-Liste; einen Sammel-`PATCH` für Lehrkräfte gibt es nicht. */
  lehrerStammdatenMehrere: { method: 'POST', path: '/lehrer/stammdaten' },
  lehrerStammdatenAendern: { method: 'PATCH', path: '/lehrer/{idLehrer}/stammdaten' },
  schuleStammdaten: { method: 'GET', path: '/schule/stammdaten' },
  einwilligungsarten: { method: 'GET', path: '/schule/einwilligungsarten' },
  einwilligungenSchueler: { method: 'GET', path: '/schueler/{idSchueler}/einwilligungen' },
  einwilligungenLehrer: { method: 'GET', path: '/lehrer/{idLehrer}/einwilligungen' },
  benutzerAngemeldet: { method: 'GET', path: '/benutzer/angemeldet/daten' },
  kompetenzen: { method: 'GET', path: '/benutzer/allgemein/kompetenzen' },
  kompetenzgruppen: { method: 'GET', path: '/benutzer/allgemein/kompetenzgruppen' },
} as const satisfies Readonly<Record<string, SvwsOperation>>;
