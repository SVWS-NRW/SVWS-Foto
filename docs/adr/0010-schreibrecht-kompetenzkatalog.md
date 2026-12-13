# ADR 0010: Schreibrecht über den Kompetenzkatalog des Servers

## Status

Akzeptiert

## Kontext

Ob ein Benutzer Fotos schreiben darf, entscheidet der SVWS-Server über Kompetenzen:

| Personenkreis | Kompetenz | Gruppe im Katalog |
|---|---|---|
| Schüler | `SCHUELER_INDIVIDUALDATEN_AENDERN` | „Schüler Individualdaten“ / „Ändern“ |
| Lehrkräfte | `LEHRERDATEN_AENDERN` | „Lehrerdaten“ / „Ändern“ |

Ohne die passende Kompetenz lehnt der Server jedes Speichern ab. Die **numerischen IDs** dieser
Kompetenzen stehen nicht in der OpenAPI-Spezifikation. Der Katalog
(`GET /benutzer/allgemein/kompetenzen`, `…/kompetenzgruppen`) liefert je Eintrag nur `id`,
`gruppe_id` und `bezeichnung`, keinen stabilen Namen. Beide Gruppen führen eine Kompetenz
„Ändern“ — erst die Gruppe unterscheidet sie.

## Entscheidung

- Das Schreibrecht wird zur Laufzeit **aus dem Katalog ermittelt** (`PhotoPermissionService`):
  erst die Gruppe über ihre Bezeichnung, dann darin die ändernde Kompetenz.
- Verglichen wird mit **mehreren Wortstämmen** (`ndern`, `bearbeit`, `schreib`) und ohne Umlaute.
  Katalogtexte gehören zur Serverversion, nicht zum Datenvertrag; ein zu enger Suchbegriff
  spräche einem berechtigten Benutzer sein Recht ab.
- Administratoren (`istAdmin`) dürfen immer. Sonst gilt: im Zweifel **verweigern**.
- **Login-Gate:** Die Anmeldung verlangt **mindestens eine** der beiden Kompetenzen. Ohne beide
  wird sie mit einem Hinweis abgelehnt, statt in eine Anwendung zu führen, in der nichts
  gespeichert werden kann. Die Anwendung startet im Personenkreis, den der Benutzer bearbeiten
  darf; der andere bleibt im Umschalter sichtbar, aber gesperrt.

## Konsequenzen

- Die Anwendung prüft kein eigenes Rollenmodell; maßgeblich ist allein die Rechteverwaltung des
  SVWS-Servers.
- Ändert der Server die Bezeichnungen grundlegend, kann die Auflösung scheitern; dann wird
  konservativ verweigert, und der Test des `PhotoPermissionService` ist die Stelle zum Anpassen.
- Die Statusleiste zeigt „Nur-Lese-Modus“, wenn im gewählten Personenkreis das Recht fehlt.
