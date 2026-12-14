# ADR 0006: Basic Auth und Kennwortablage

## Status

Akzeptiert

## Kontext

Der SVWS-Server authentifiziert jede REST-Anfrage per **HTTP Basic Auth**. Es gibt kein Token,
das man nach der Anmeldung statt des Kennworts verwenden könnte. Die Anwendung muss Benutzername
und Kennwort deshalb während der ganzen Sitzung kennen.

Gleichzeitig ist es bequem, das Kennwort nicht bei jedem Start neu einzugeben. Ein Kennwort im
`localStorage` oder in einer Einstellungsdatei läge aber praktisch im Klartext auf der Platte.

## Entscheidung

- **Anmeldung:** Die Zugangsdaten werden mit `GET /benutzer/angemeldet/daten` geprüft. Erst wenn
  auch Schreibrecht ([ADR 0010](0010-schreibrecht-kompetenzkatalog.md)), Schuljahr und
  Personenliste geladen sind, wechselt die Oberfläche in den Arbeitsbereich. Scheitert ein
  Schritt, bleibt der Anwender mit einer Meldung auf der Anmeldeseite.
- **Während der Sitzung** liegen die Zugangsdaten nur im Arbeitsspeicher; jede Anfrage trägt den
  Basic-Kopf (UTF-8-kodiert, siehe [ADR 0005](0005-svws-rest-integration.md)).
- **Gespeichert** werden nach erfolgreicher Anmeldung Serveradresse, Schema und Benutzername
  (`localStorage`, Schlüssel `svws-foto.connection`).
- **Kennwort merken** gibt es nur in der Desktop-App und nur auf ausdrücklichen Wunsch:
  - Ablage über Electron **`safeStorage`** (Windows: DPAPI, Linux: Schlüsselbund) in
    `secrets.json` im Benutzerverzeichnis der App.
  - Meldet `safeStorage` kein echtes Backend (unter Linux ohne Schlüsselbund fällt Electron auf
    `basic_text` zurück), erscheint die Option ausgegraut und nicht gesetzt, mit dem Hinweis
    „Auf diesem Computer ist kein sicherer Schlüsselspeicher verfügbar.“
  - In der Web-App wird das Kennwort **nie** gespeichert; die Option erscheint dort nicht.
  - Das Kennwort ist an **Serveradresse, Schema und Benutzername** gebunden. Die Bindung liegt
    mit im Tresor, nicht nur in den unverschlüsselten Einstellungen: Wer dort die Serveradresse
    umschreibt, bekommt das Kennwort nicht vorausgefüllt. Ein Kennwort aus der früheren Ablage
    ohne Bindung wird nicht mehr verwendet; es muss einmal neu eingegeben werden.
  - Ändert der Anwender in der Anmeldemaske Server, Schema oder Benutzer, wird ein vorausgefülltes
    Kennwort aus dem Feld genommen. Sonst ginge es per Basic Auth an den neuen Server.
- **Unverschlüsselte Verbindung:** `http://` bleibt zulässig, wie in den übrigen SVWS-Tools.
  Die Anmeldemaske warnt aber sichtbar, dass das Kennwort lesbar übertragen wird. Ausgenommen
  ist der eigene Rechner (`localhost`, `127.0.0.1`, `[::1]`), etwa für den Mock-Server.
- **Selbstsignierte Zertifikate** akzeptiert nur die Desktop-App, nur für die Origin des
  eingegebenen Servers und nur, wenn der Anwender „Zertifikat vertrauen“ ankreuzt. Die Freigabe
  gilt bis zum Programmende. Im Browser entscheidet der Browser selbst; dort wird das Zertifikat
  einmal beim Aufruf der Serveradresse akzeptiert.
  - Die übrigen SVWS-Electron-Apps nehmen **jedes** Zertifikat ohne Rückfrage an
    (SVWS-Tools ADR 002). SVWS Foto bleibt bei der Freigabe je Server. Einen gemerkten
    Fingerabdruck gibt es bewusst nicht: In den Schulen laufen die Server mit selbstsignierten
    Zertifikaten im Intranet, und jede Zertifikatserneuerung führte zu einer Rückfrage. Wenn so
    eine Prüfung kommt, dann einheitlich für alle SVWS-Tools.

## Konsequenzen

- Kein Kennwort im Klartext auf der Platte, in keiner der beiden Formen.
- Wer im Browser arbeitet, gibt das Kennwort bei jeder Anmeldung ein.
- Da die Anwendung das Kennwort im Speicher hält, gilt für sie dieselbe Sorgfalt wie für den
  SVWS-Client: an gemeinsam genutzten Rechnern abmelden und „Kennwort merken“ ausgeschaltet lassen.
- Eine Umstellung des SVWS-Servers auf ein Token-Verfahren beträfe nur `svws-http-client.ts` und
  die Anmeldung.
