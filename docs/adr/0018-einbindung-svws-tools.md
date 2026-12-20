# ADR 0018: Einbindung in die SVWS-Tools

## Status

Akzeptiert

## Kontext

SVWS Foto soll Teil der SVWS-Tools werden. Deren Paket bündelt die Web-App-ZIPs der einzelnen
Werkzeuge und wird in das Apps-Verzeichnis des SVWS-Servers entpackt
([SVWS-Tools ADR 001](https://github.com/SVWS-NRW/SVWS-Tools/blob/master/docs/adr/adr001-svws-tools-deployment.md)).
Daraus ergeben sich zwei Anforderungen:

- **Auslieferung unter `/app/<werkzeug>/`:** Der SVWS-Server liefert dort nur Dateien mit den
  Endungen `.html`, `.js`, `.css`, `.png`, `.jpg`, `.svg`, `.ico` und `.woff2` aus (dazu
  `.js.map` und `.css.map`; siehe `APIApps` im SVWS-Server). Die Gesichtserkennung
  ([ADR 0012](0012-gesichtserkennung-offline.md)) braucht aber eine WASM-Runtime (`.wasm`) und
  ein Modell (`.tflite`). Unter dem SVWS-Server wären beide nicht erreichbar; Aufrichten und
  automatischer Zuschnitt fielen aus.
- **Vorbelegung der Anmeldung:** Die SVWS-Tools stellen Serveradresse und Standard-Schema über
  die Datei `start/svws-tools-config.js` bereit, die `window.SVWS_TOOLS_CONFIG` setzt
  ([SVWS-Tools ADR 002](https://github.com/SVWS-NRW/SVWS-Tools/blob/master/docs/adr/adr002-electron-installer.md),
  Abschnitt „Vorbelegung der Tools“). Jedes Werkzeug soll sie optional einbinden.

## Entscheidung

### Dateien der Gesichtserkennung enden auf `.js`

- `scripts/copy-mediapipe-wasm.mjs` legt die Dateien unter `public/mediapipe/` ab, die
  Binärdateien mit angehängtem `.js`: `vision_wasm_internal.wasm.js`,
  `vision_wasm_nosimd_internal.wasm.js` und `blaze_face_short_range.tflite.js`. Der Inhalt bleibt
  Byte für Byte unverändert. Die Ladeskripte der Runtime (`vision_wasm_*internal.js`) behalten
  ihren Namen.
- `MediapipeAssetsService` liest die passende Runtime (mit oder ohne SIMD, wie MediaPipe es
  vorgibt) und das Modell per `fetch` als Bytes. Die Runtime erhält MediaPipe als Blob-URL vom
  Typ `application/wasm`, das Modell als `modelAssetBuffer`. Die Blob-URL wird nach dem Erzeugen
  des Detektors wieder freigegeben.
- Derselbe Weg gilt überall: im Desktop-Paket (`file://`), auf einem beliebigen Webserver und
  unter `/app/foto/` des SVWS-Servers. Es gibt weiterhin keine Netzabfrage außerhalb der
  Anwendung.

Verworfen:

- **Base64 in einer `.js`-Datei:** Ein Drittel größer und muss erst dekodiert werden. Der
  SVWS-Server liefert die Bytes unverändert aus; eine Umkodierung bringt nichts.
- **Nur den SVWS-Server erweitern (`.wasm`, `.tflite`):** Sinnvoll, aber SVWS Foto liefe dann erst
  ab der Serverversion mit dieser Änderung. Kommt die Erweiterung, kann dieser Umweg entfallen.

### Vorbelegung über `svws-tools-config.js`

- `index.html` bindet `../start/svws-tools-config.js` als gewöhnliches Skript ein. Fehlt die
  Datei (eigenständige Web-App, Desktop-App), antwortet der Server mit 404, und es ändert sich
  nichts.
- `readSvwsToolsConfig` übernimmt nur eine `http(s)`-Adresse ohne Parameter und Fragment und ein
  Schema aus Buchstaben, Ziffern, `_`, `.` und `-`. Alles andere wird ignoriert.
- Die Werte gelten **vor** einer gespeicherten Verbindung (`CredentialStorageService.load`), wie
  in den anderen SVWS-Tools; ohne gespeicherte Verbindung liefert sie `defaultConnection`. Ein
  gemerktes Kennwort wird nur geladen, wenn es zur danach geltenden Adresse gehört. Benutzername
  und Kennwort werden nie vorbelegt. (Ursprünglich hatte Gespeichertes Vorrang; das führte dazu,
  dass eine später vom IT-Dienstleister gesetzte Adresse wirkungslos blieb.)

## Konsequenzen

- SVWS Foto läuft als Teil der SVWS-Tools unter `/app/foto/` vollständig, auch mit
  Gesichtserkennung. Geprüft mit einem Testserver, der die Auslieferungsregeln von `APIApps`
  nachbildet.
- Die Binärdateien tragen eine irreführende Endung. Der Kommentar im Kopierskript und diese ADR
  erklären das.
- Für die Aufnahme in die SVWS-Tools braucht es dort einen Eintrag in `tools.json` (Ordner
  `foto`, Asset `svws-foto-{version}-webserver.zip`) und eine Kachel auf der Startseite. Das
  geschieht im Repository der SVWS-Tools.
