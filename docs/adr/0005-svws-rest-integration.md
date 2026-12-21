# ADR 0005: SVWS-REST-Integration über eine eigene, schmale API-Schicht

## Status

Akzeptiert

## Kontext

SVWS Foto spricht ausschließlich mit der REST-Schnittstelle des SVWS-Servers. Die OpenAPI-
Spezifikation umfasst mehrere hundert Operationen; genutzt werden davon 17. Ein vollständig
generierter Client brächte viel ungenutzten Code ins Repository, und seine Typen sind durchgehend
optional, sodass jede Stelle sie ohnehin noch einmal prüfen müsste.

Maßstab für jeden Aufruf ist die veröffentlichte Spezifikation
<https://svws.release.svws-devops.de/openapi/server.json>. An einigen Stellen weicht das tatsächliche
Verhalten des Servers davon ab oder lässt Fragen offen; diese Stellen sind im Betrieb aufgefallen
und müssen erhalten bleiben.

## Entscheidung

### Aufbau

- `src/shared/api/http/` enthält den Transport:
  - `svws-operations.ts` — Tabelle der 17 genutzten Operationen (Methode und Pfad wie in der
    Spezifikation).
  - `build-url.ts` — setzt `<Serveradresse>/db/<schema>/…` zusammen, unabhängig von
    abschließendem `/`, Port, `http://` oder Pfadpräfix.
  - `svws-http-client.ts` — `fetch` mit Basic Auth, Fehlerabbildung auf `SvwsApiError`.
  - `api-error-message.service.ts` — übersetzt Fehler in deutsche Meldungen; falsches Kennwort,
    fehlende Berechtigung und nicht erreichbarer Server sind unterscheidbar.
- `src/shared/api/types/` enthält handgeschriebene Antwortformen, **nur mit den genutzten Feldern**
  in der Schreibweise der Spezifikation, und je Form einen Type-Guard. Fremddaten kommen als
  `unknown` herein und werden an dieser Grenze verengt.
- `src/shared/api/*-api.service.ts` bindet die Operationen an die Domänentypen der Anwendung.
  Kein anderer Ordner ruft den Server auf.
- `npm run check:openapi` gleicht die Operationstabelle gegen die veröffentlichte Spezifikation
  ab und schlägt fehl, wenn eine Operation fehlt.

### Mindestversion

SVWS-Server **1.5.1**. Die Kompatibilität wurde gegen die veröffentlichte Spezifikation geprüft
(sie meldete zum Zeitpunkt der Prüfung `info.version` 1.5.0); alle 17 Operationen sind dort
vorhanden.

### Beibehaltene Umgehungen

Jede dieser Stellen ist im Code kommentiert und verweist auf diese ADR.

| Stelle | Verhalten des Servers | Umgang |
|---|---|---|
| Basic Auth | Benutzername und Kennwort können Umlaute enthalten; `btoa` allein verträgt sie nicht | Kopfzeile wird aus UTF-8-Bytes kodiert |
| Leere Antwort | `PATCH /lehrer/{id}/stammdaten` antwortet `200` ohne Rumpf, der Schüler-PATCH `204` | Ein leerer 2xx-Rumpf gilt unabhängig vom Status als „kein Ergebnis“ |
| Ungültiges JSON | Statt JSON kommt z. B. die HTML-Fehlerseite eines vorgeschalteten Servers | wird als `SvwsApiError` gemeldet statt als roher `SyntaxError` |
| Fehlertext | Eine `400` ohne Begründung verschweigt das beanstandete Attribut | Der Servertext wird angehängt, auf 500 Zeichen gekürzt |
| Lehrer-PATCH | `id` im Rumpf wird mit `400` abgelehnt („… für ein Patch nicht zugelassen: id“) | Der Rumpf enthält nur `foto`; die Kennung steht im Pfad |
| Lehrer-Sammelspeichern | Es gibt keinen Sammel-PATCH für Lehrkräfte | Lehrerfotos werden einzeln gespeichert ([ADR 0008](0008-fotos-als-base64.md)) |
| Geschlecht | Lehrerstammdaten führen eine Kennzahl (3, 4, 5, 6), die Schüler-Auswahlliste einen Buchstaben | Abbildung auf `m/w/d/x`, Unbekanntes wird `x` |
| Kataloge | Einträge ohne `id`, ohne Kürzel oder unsichtbare Kurse und Jahrgänge kommen vor | Listen werden tolerant gelesen: Einträge ohne `id` entfallen, Kürzel fallen auf Beschreibung bzw. ID zurück, nur sichtbare Kurse und Jahrgänge erscheinen |
| Auswahlliste | `GET /schueler/abschnitt/{id}/auswahlliste` liefert ein Objekt mit Klassen, Kursen und Jahrgängen | Diese Kataloge werden von dort übernommen; nur der Statuskatalog wird separat geladen |

## Konsequenzen

- Der Zugriffscode ist klein und vollständig lesbar; jede Operation ist gegen die Spezifikation
  geprüft und durch Tests mit einem nachgebildeten `fetch` abgedeckt.
- Neue Endpunkte erfordern Handarbeit: Eintrag in `svws-operations.ts`, Antwortform mit Guard,
  Wrapper-Methode und Tests. Danach `npm run check:openapi` ausführen.
- Ändert der SVWS-Server sein Verhalten an einer der Umgehungen, ist sie über den Verweis auf
  diese ADR im Code auffindbar.
- Die Zugangsdaten reisen bei jeder Anfrage per Basic Auth mit
  (siehe [ADR 0006](0006-basic-auth-kennwortablage.md)).
