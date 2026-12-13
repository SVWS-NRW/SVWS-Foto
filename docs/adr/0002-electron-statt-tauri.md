# ADR 0002: Electron statt Tauri als Desktop-Hülle

## Status

Akzeptiert

## Kontext

Die erste Desktop-Fassung von SVWS Foto lief in Tauri. Bei näherem Hinsehen wurden dessen Stärken
nicht genutzt: Die Rust-Seite bestand aus rund zwei Dutzend Zeilen mit vier Standard-Plugins
(HTTP, Dateidialog, Dateisystem, Ablage), eine Content-Security-Policy war nicht gesetzt. Dafür
brachte Tauri zwei Nachteile mit:

- Unter Linux rendert Tauri mit **WebKitGTK**. Kamera, WebAssembly und Canvas-Filter verhalten
  sich dort anders als in Chromium; jede Funktion musste auf zwei Engines geprüft werden.
- Dateizugriff, HTTP und Ablage liefen über Tauri-eigene APIs. Dadurch entstanden getrennte
  Codepfade für Desktop und Browser.

Die übrigen SVWS-Werkzeuge liefern ihre Desktop-Fassung mit **Electron** aus und bauen sie mit
`electron-builder` (NSIS-Installer, AppImage, Startmenü-Gruppe „SVWS“).

## Entscheidung

- Die Desktop-App ist **dieselbe Web-App in einer dünnen Electron-Hülle**. Electron lädt den
  Vite-Build aus `dist/` per `file://`.
- Die Hülle (`electron/`) übernimmt nur, was im Browser nicht geht:
  - `main.cjs` — Fenster, Laden der Oberfläche, Annahme selbstsignierter Zertifikate je
    Server-Origin (nur nach ausdrücklicher Freigabe durch den Anwender, nur im Speicher), Lesen
    der `impressum.js` neben der ausführbaren Datei.
  - `cors.cjs` — CORS-Korrektur: Der SVWS-Server antwortet mit `Access-Control-Allow-Origin: *`
    zusammen mit Zugangsdaten, was Chromium ablehnt. Umgeschrieben werden nur Antworten auf
    Anfragen der eigenen Oberfläche an fremde `http(s)`-Ziele. Wirksam wird das nur in der
    Entwicklung (`npm run electron:dev`, Oberfläche unter `http://localhost:1420`): Für eine per
    `file://` geladene Oberfläche setzt Electron CORS nicht durch. In der ausgelieferten App ist
    die Korrektur deshalb nur eine Absicherung, falls sich das Verhalten von Chromium ändert.
  - `secrets.cjs` — Kennwortablage über `safeStorage` (siehe [ADR 0006](0006-basic-auth-kennwortablage.md)).
  - `preload.cjs` — stellt diese Funktionen als `window.svwsFoto` bereit; IPC-Aufrufe werden nur
    aus der eigenen Oberfläche beantwortet.
- Ziele: **Windows-Installer (NSIS)** und **AppImage**. Kein macOS-Paket, keine portable Exe.

## Konsequenzen

- Linux und Windows rendern mit derselben Engine (Chromium); Kamera, WASM und Canvas verhalten
  sich gleich wie in Chrome und Edge.
- Komponenten und Composables wissen nicht, ob sie in Electron oder im Browser laufen
  (siehe [ADR 0003](0003-eine-codebasis-plattform-adapter.md)).
- Die Pakete sind deutlich größer als mit Tauri (Windows-Installer rund 127 MB, fast alles
  Electron selbst). Für ein Werkzeug, das in der Schulverwaltung einmal installiert wird, ist das
  vertretbar. Damit es dabei bleibt, stehen alle Pakete in `devDependencies`: Vite bündelt sie
  nach `dist/`, und `electron/*.cjs` lädt nur Node- und Electron-Module. So landet kein
  `node_modules` im `app.asar` (rund 25 MB: Oberfläche samt MediaPipe-Runtime und -Modell).
- Build und Release folgen dem Ablauf der übrigen SVWS-Werkzeuge (`npm run release`).
