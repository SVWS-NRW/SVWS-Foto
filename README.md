# SVWS Foto

Fotoverwaltung für den SVWS-Server: Fotos von Schülerinnen, Schülern und Lehrkräften einlesen,
zuordnen, zuschneiden und über die REST-Schnittstelle des SVWS-Servers speichern.

Dieses README richtet sich an Entwicklerinnen und Entwickler (Setup, Architektur, Erweiterung,
Release). Das Benutzerhandbuch steht in [`docs/`](docs/index.md).

## Zweck und Kontext

SVWS Foto ist ein Werkzeug aus der Familie der SVWS-Tools. Es arbeitet ausschließlich mit der
REST-Schnittstelle des SVWS-Servers (ab Version 1.5.1) und braucht kein eigenes Backend.

Funktionsumfang:

- Personenliste für **Schüler** und **Lehrkräfte** mit clientseitigen Filtern
- Fotoimport aus einem Ordner mit automatischer Zuordnung (Dateiname = ID, `Bildimport.txt`,
  `meta.xml`) oder manuell per Doppelklick, Kontextmenü und Ziehen und Ablegen
- Webcam-Aufnahme mit direktem Speichern
- nicht-destruktiver Bildeditor (Zuschnitt, Drehung, Feinrotation, Helligkeit, Kontrast,
  Sättigung, Farbtemperatur)
- automatischer Zuschnitt und Aufrichten per Gesichtserkennung, offline im Client
- gebündeltes Speichern, Bearbeiten und Löschen gespeicherter Fotos
- Stapel-Verkleinern ganzer Fotoordner
- Anzeige des Einwilligungsstatus „Foto“

## Leitgedanken

Aus den [ADRs](#adr-übersicht):

- Single-Page-Application mit Vue 3 und TypeScript, kein eigenes Backend
- eine Codebasis für Web-App und Desktop-App; Plattformunterschiede nur in Adaptern
- direkte REST-Kommunikation mit dem SVWS-Server per Basic Auth über eine eigene, schmale API-Schicht
- strenges Schichtenmodell: Komponenten zeigen an, Services rechnen
- Bilder verlassen das Gerät nur in Richtung des eigenen SVWS-Servers

## Tech-Stack

| Baustein | Wahl |
|---|---|
| Frontend | Vue 3 (`<script setup lang="ts">`), TypeScript `strict` |
| UI | PrimeVue 4, Design-System der SVWS-Apps (Aura, Emerald), Dunkelmodus |
| Zustand | Pinia |
| Routing | Vue Router mit Hash-History |
| Build | Vite (`base: './'`) |
| Desktop | Electron, electron-builder (NSIS, AppImage) |
| SVWS-Zugriff | eigene HTTP-Schicht über `fetch` (`src/shared/api/`) |
| Gesichtserkennung | MediaPipe BlazeFace (WebAssembly, offline) |
| Tests | Vitest, `@vue/test-utils`, jsdom |
| Qualität | ESLint, Prettier, `vue-tsc` |

## Voraussetzungen

- **Node.js ≥ 22.18** und npm
- Zugriff auf einen SVWS-Server ab Version 1.5.1 mit gültigen Zugangsdaten — oder der
  eingebaute Mock-Server (`npm run dev:mock`)
- für den Release: siehe [Release erstellen](#release-erstellen)

## Schnellstart

```bash
npm install
npm run dev
```

Die App läuft im Vite-Dev-Server unter `http://localhost:1420`. `npm install` kopiert dabei die
MediaPipe-WASM-Runtime und das Modell der Gesichtserkennung nach `public/mediapipe/` (nicht im
Repository).

Ohne SVWS-Server:

```bash
npm run dev:mock
```

Das startet denselben Dev-Server mit einem nachgebildeten SVWS-Server (nur Fantasiedaten).
Anmelden mit Serveradresse `http://localhost:1420`, Schema `mockschule` (erscheint in der Auswahlliste), Benutzer `admin`,
Kennwort `admin`. Beispielfotos zum Importieren liegen in `dev/mock-svws/import-beispiel/`. Der
Mock ist nur im Modus `mock` aktiv und nie Teil des Builds.

Als Desktop-App:

```bash
npm run electron:dev
```

## npm-Skripte

| Skript | Zweck |
|---|---|
| `npm run dev` | Vite-Dev-Server (Port 1420) |
| `npm run dev:mock` | Dev-Server mit Mock-SVWS und Fantasiedaten |
| `npm run electron:dev` | Dev-Server und Electron-Fenster darauf |
| `npm run build` | Typprüfung und Produktions-Build nach `dist/` |
| `npm run preview` | lokale Vorschau des Builds |
| `npm run electron:build` | Desktop-Paket für die aktuelle Plattform |
| `npm run electron:build:win` | Windows-Installer (NSIS) |
| `npm run release [patch\|minor\|major]` | Version erhöhen, alle Pakete bauen, pushen, Release-Entwurf anlegen |
| `npm run release:build` | nur die Release-Dateien in `release/` bauen |
| `npm run release:github` | nur den GitHub-Release-Entwurf aus `release/` anlegen |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` | Prettier über `src/` |
| `npm run typecheck` | `vue-tsc --noEmit` |
| `npm run test` / `test:watch` | Vitest |
| `npm run test:coverage` | Vitest mit Coverage-Schwelle für Services |
| `npm run check:openapi` | genutzte SVWS-Operationen gegen die veröffentlichte OpenAPI-Spezifikation prüfen (braucht Netz) |
| `npm run docs:screenshots` | Screenshots des Handbuchs neu erzeugen |
| `npm run copy:wasm` | MediaPipe-WASM-Runtime erneut kopieren |

`npm run docs:screenshots` startet den Mock-Server, steuert einen lokal installierten Edge oder
Chrome über `playwright-core` und schreibt die Bilder nach `docs/assets/`. Vorher prüft das Skript,
dass der Produktions-Build keinen Mock-Code enthält.

## Electron-Desktop-App

Die Desktop-App ist dieselbe Web-App in einer dünnen Electron-Hülle ([ADR 0002](docs/adr/0002-electron-statt-tauri.md)).
Electron lädt `dist/index.html` per `file://`. Die Hülle in `electron/` übernimmt nur, was im
Browser nicht geht:

| Datei | Aufgabe |
|---|---|
| `main.cjs` | Fenster, Annahme selbstsignierter Zertifikate je Server (nur nach Freigabe durch den Anwender), Lesen von `impressum.js` neben der ausführbaren Datei |
| `cors.cjs` | CORS-Korrektur für Antworten des SVWS-Servers |
| `secrets.cjs` | Kennwortablage über `safeStorage` |
| `preload.cjs` | stellt diese Funktionen als `window.svwsFoto` bereit |

Ergebnisse von `electron-builder` landen in `release/`:

- `SVWS-Foto-Setup-<version>.exe` — Windows-Installer, Startmenü-Gruppe „SVWS“
- `SVWS-Foto-<version>.AppImage` — Linux

## Release erstellen

Ein Release besteht aus drei Dateien: Windows-Installer, AppImage und Web-App-ZIP
(`svws-foto-<version>-webserver.zip`).

Voraussetzungen:

- Arbeitsbaum sauber, Branch mit Upstream auf GitHub
- [GitHub CLI](https://cli.github.com/) angemeldet (`gh auth status`)
- **unter Linux:** `wine` für den Windows-Installer
- **unter Windows:** WSL mit einer Linux-Distribution für das AppImage (siehe unten)
- **zum Signieren (optional, nur Linux):** SafeNet-USB-Token eingesteckt und `winsign` (svws-sign-linux) verfügbar

Ablauf:

```bash
npm run release          # patch
npm run release minor
npm run release major
npm run release -- --dry-run   # zeigt nur die Schritte
npm run release -- --no-sign   # Windows-Installer nicht signieren
```

[`scripts/release.mjs`](scripts/release.mjs) führt nacheinander aus:

1. Voraussetzungen prüfen — bricht ab, bevor etwas verändert wird
2. `npm version <stufe>` — Commit und Tag `v<version>`
3. `npm run release:build` — alle drei Dateien nach `release/`
4. Windows-Installer signieren (nur mit Token, siehe unten)
5. `git push --follow-tags`
6. `npm run release:github` — Release-Entwurf mit den drei Dateien

**Signierung:** Ist der Token eingesteckt und `winsign` vorhanden, fragt das Skript vor dem
Versionssprung einmal die PIN ab (verdeckt, oder aus `TOKEN_PIN`) und signiert
`SVWS-Foto-Setup-<version>.exe` nach dem Build. Die PIN geht nur über die Umgebung an `winsign`
und wird nicht gespeichert; es gibt keinen zweiten Versuch, damit eine falsche PIN den Token nicht
sperrt. Schlägt die Signierung fehl, wird die Versionserhöhung wie beim Build zurückgenommen.
Ohne Token oder `winsign` erscheint eine Warnung, und der Installer bleibt unsigniert. Anpassbar
über `SIGN_CMD` und `SAFENET_MODULE` (Standard `/usr/lib/libeToken.so`). Das AppImage und das
Web-App-ZIP werden nicht signiert.

Danach auf GitHub unter **Releases** den Entwurf öffnen, Release-Notes ergänzen und
veröffentlichen.

**Erstes Release (1.0.0):** Das Repo steht bereits auf 1.0.0, deshalb ohne Versionserhöhung:

```bash
npm run release:build
git tag v1.0.0
git push origin v1.0.0
npm run release:github
```

Ab dann erhöht `npm run release` die Version wie oben.

Fehlerfälle:

- **Build schlägt fehl:** Commit und Tag der Versionserhöhung werden lokal zurückgenommen; gepusht
  wurde nichts.
- **Push oder Upload schlägt fehl:** Version und Dateien sind vorhanden. Ohne neuen Build
  fortsetzen mit `git push --follow-tags` und `npm run release:github`.

### Release unter Windows (AppImage über WSL)

Unter Windows baut `release:build` den Installer nativ und das AppImage in WSL
([`scripts/build-appimage-wsl.sh`](scripts/build-appimage-wsl.sh)). Das Skript kopiert `dist/`,
`electron/`, `build/` und die Paketdateien in ein Verzeichnis im WSL-Dateisystem
(`~/.cache/svws-foto-appimage`), installiert dort die Linux-Abhängigkeiten und kopiert das fertige
AppImage zurück nach `release/`.

Einmalige Einrichtung:

1. WSL mit einer Linux-Distribution installieren (`wsl --install`).
2. In WSL **Node.js 22** installieren, z. B. das Linux-Archiv (`node-v22.*-linux-x64.tar.gz`) von
   nodejs.org nach `~/node` entpacken und `~/node/bin` in `~/.profile` dem `PATH` hinzufügen:

   ```bash
   mkdir -p ~/node && tar -xzf node-v22.*-linux-x64.tar.gz -C ~/node --strip-components=1
   echo 'export PATH="$HOME/node/bin:$PATH"' >> ~/.profile
   ```

3. Prüfen, dass Windows beides findet (die Skripte rufen WSL über eine Login-Shell auf, die
   `~/.profile` liest):

   ```bash
   wsl -e bash -lc "node --version"
   wsl -e bash -lc "npm --version"
   ```

Der erste Lauf lädt die Linux-Variante von Electron und das AppImage-Werkzeug herunter.

Solange WSL nicht eingerichtet ist, lässt sich lokal ohne AppImage bauen:

```bash
npm run release:build -- --skip-linux
```

`--skip-linux` ist nur für Testbauten gedacht; ein veröffentlichtes Release enthält immer alle drei
Dateien.

## Build und Auslieferung (Web)

```bash
npm run build
npm run preview
```

- `base: './'` und Hash-Routing: Der Build läuft unter beliebigem Unterpfad (z. B. `tools/foto/`),
  aus einem entpackten ZIP und per `file://` in Electron.
- Das Web-App-ZIP enthält den Inhalt von `dist/` samt `impressum.example.js`. Die Schule legt
  daneben eine eigene `impressum.js` ab; fehlt sie, zeigt die App das Beispiel mit Hinweis.
- `docs/datenschutz.md` wird beim Build in die App eingebettet.
- Im Browser greift die Same-Origin-Policy: Die Web-App erreicht nur einen SVWS-Server unter
  demselben Ursprung. Für fremde Server ist die Desktop-App gedacht.
- Als Teil der SVWS-Tools liegt die Web-App unter `/app/foto/` des SVWS-Servers. Dort werden nur
  bestimmte Dateiendungen ausgeliefert; die Dateien der Gesichtserkennung enden deshalb alle auf
  `.js`. `index.html` bindet optional `../start/svws-tools-config.js` ein und übernimmt daraus
  Serveradresse und Schema als Vorgabe, die vor Gespeichertem gilt ([ADR 0018](docs/adr/0018-einbindung-svws-tools.md)).

Anwenderseitig ist die Installation im [Handbuch, Kapitel 2](docs/handbuch/02-installation-start.md)
beschrieben.

## Architekturüberblick

### Schichten

```text
Components (*.vue)          Darstellung, nur UI-Bedingungen
    ↓
Composables (use*.ts)       reaktiver UI-Zustand, orchestrieren Services
    ↓
Services (*.service.ts)     gesamte Fachlogik, kein Vue-Import, ohne DOM/HTTP testbar
    ↓
API-Schicht (shared/api/)   einziger Zugang zum SVWS-Server
```

Pinia-Stores halten nur Zustand und delegieren an Services. Details:
[ADR 0004](docs/adr/0004-schichtenmodell-projektstruktur.md).

### Plattform-Adapter

`src/shared/platform/` ist die einzige Stelle mit Zugriff auf `window.svwsFoto`, die File System
Access API und `localStorage` ([ADR 0003](docs/adr/0003-eine-codebasis-plattform-adapter.md)).
Bewusste Ausnahme: Das Farbschema (`useTheme`, Inline-Skript in `index.html`) nutzt `localStorage`
direkt, damit es vor dem ersten Zeichnen feststeht und die Seite nicht hell aufblitzt.

| Fähigkeit | Chrome, Edge, Electron | Firefox |
|---|---|---|
| Ordner lesen | File System Access API | `<input webkitdirectory>` |
| In Ordner schreiben | File System Access API | ZIP-Download |
| Datei speichern | Speichern-Dialog | Download |
| Kennwort merken | nur Electron (`safeStorage`) | — |

### SVWS-Zugriff

- `src/shared/api/http/svws-operations.ts` listet die 17 genutzten Operationen.
- Antworten kommen als `unknown` herein und werden in `src/shared/api/types/` per Type-Guard
  verengt.
- Fehler werden in drei unterscheidbare Meldungen übersetzt (Zugangsdaten, Berechtigung,
  Erreichbarkeit).
- Bewusst beibehaltene Abweichungen vom dokumentierten Serververhalten:
  [ADR 0005](docs/adr/0005-svws-rest-integration.md).

## Verzeichnisstruktur

```text
src/
  app/                  Einstieg, Router, PrimeVue-Konfiguration, Arbeitsbereich
  features/
    about/              Dialog „Über diese Software“
    auth/               Anmeldung, Schreibrecht
    auto-crop/          Gesichtserkennung, Zuschnitt, Aufrichten
    consent/            Einwilligungsstatus
    image-editor/       Bildeditor, Render-Pipeline
    image-tools/        Stapel-Verkleinern
    legal/              Hilfe, Impressum, Datenschutzhinweise
    person-list/        Personenliste und Filter (Schüler und Lehrkräfte)
    photo-import/       Ordnerimport, Kacheln, Zuordnung, Sammel-Speichern
    settings/           Einstellungen und Verbindungsdaten
    webcam-capture/     Webcam-Aufnahme
  shared/
    api/                SVWS-Zugriff (http/, types/, *-api.service.ts)
    platform/           Plattform-Adapter (Browser, Electron)
    components/ composables/ services/ types/ utils/ testing/
  stores/               Pinia-Stores
electron/               Electron-Hülle (main, preload, CORS, Kennwortablage)
dev/mock-svws/          Mock-SVWS mit Fantasiedaten (nur im Modus mock)
scripts/                Release, WASM-Kopie, OpenAPI-Abgleich, Screenshots
public/                 Modell der Gesichtserkennung, Beispiel-Impressum
build/                  Icons für electron-builder
docs/
  index.md              Benutzerhandbuch (Einstieg)
  handbuch/             Kapitel des Handbuchs
  assets/               Screenshots
  adr/                  Architecture Decision Records
  datenschutz.md        Datenschutzhinweise
```

Jedes Feature hat dieselbe Unterstruktur: `components/`, `composables/`, `services/`, ggf.
`types/`. `shared/` und `stores/` importieren nie aus `features/`; der Graph aus Features und
Stores ist zyklenfrei. Beides prüft `npm run check:graph` (auch in der CI).

## Qualitäts-Gates

Diese Prüfungen laufen auch in der CI (`.github/workflows/ci.yml`) und müssen vor jedem Merge
grün sein:

```bash
npm run format:check    # Prettier über src, electron, scripts, dev
npm run lint            # 0 Fehler, 0 Warnungen
npm run check:graph     # keine Zyklen, keine Importe aus features/ in stores/ und shared/
npm run typecheck
npm run test:coverage   # Services ≥ 80 % in allen Kennzahlen
npm run build
```

ESLint erzwingt unter anderem: kein `any`, explizite Rückgabetypen, Dateien ≤ 200 Zeilen,
Funktionen ≤ 40 Zeilen, Komplexität ≤ 10, Verschachtelung ≤ 3.

Nach Änderungen an der API-Schicht zusätzlich `npm run check:openapi` ausführen.

## ADR-Übersicht

Die Architekturentscheidungen stehen in [`docs/adr/`](docs/adr/):

| Nr. | Entscheidung |
|---|---|
| [0001](docs/adr/0001-spa-vue-typescript.md) | Single-Page-Application mit Vue 3 und TypeScript |
| [0002](docs/adr/0002-electron-statt-tauri.md) | Electron statt Tauri als Desktop-Hülle |
| [0003](docs/adr/0003-eine-codebasis-plattform-adapter.md) | Eine Codebasis, Plattform-Adapter und Web-App |
| [0004](docs/adr/0004-schichtenmodell-projektstruktur.md) | Schichtenmodell und Projektstruktur |
| [0005](docs/adr/0005-svws-rest-integration.md) | SVWS-REST-Integration über eine eigene, schmale API-Schicht |
| [0006](docs/adr/0006-basic-auth-kennwortablage.md) | Basic Auth und Kennwortablage |
| [0007](docs/adr/0007-pinia.md) | Geteilter Zustand mit Pinia |
| [0008](docs/adr/0008-fotos-als-base64.md) | Fotos als Base64, Sammel-PATCH ohne Teilerfolg |
| [0009](docs/adr/0009-filtern-im-client.md) | Filtern und Suchen im Client |
| [0010](docs/adr/0010-schreibrecht-kompetenzkatalog.md) | Schreibrecht über den Kompetenzkatalog des Servers |
| [0011](docs/adr/0011-nicht-destruktive-bearbeitung.md) | Nicht-destruktive Bildbearbeitung in einem Renderdurchgang |
| [0012](docs/adr/0012-gesichtserkennung-offline.md) | Gesichtserkennung offline mit MediaPipe |
| [0013](docs/adr/0013-drehrichtung-punktwert.md) | Drehrichtung über den Punktwert der Gesichtserkennung |
| [0014](docs/adr/0014-zuschnitt-geschaetzter-scheitel.md) | Zuschnitt über den geschätzten Scheitel |
| [0015](docs/adr/0015-keine-bildautomatik.md) | Keine automatische Belichtungs- und Farbkorrektur |
| [0016](docs/adr/0016-design.md) | Design: PrimeVue Lara mit Akzent „Dark Blue“ (ersetzt durch 0017) |
| [0017](docs/adr/0017-design-system.md) | Design-System der SVWS-Apps (Aura, Emerald) |
| [0018](docs/adr/0018-einbindung-svws-tools.md) | Einbindung in die SVWS-Tools (Auslieferung unter `/app/`, Vorbelegung) |

## Hinweise für Beiträge

- Kleine, klar abgegrenzte Pull Requests bevorzugen.
- Neue Fachlogik gehört in einen Service mit `*.spec.ts`, nicht in eine Komponente.
- Bei Struktur- oder Architekturänderungen die passende ADR ergänzen oder eine neue anlegen.
- Neue SVWS-Endpunkte: Operation in `svws-operations.ts`, Antwortform mit Guard, Wrapper und
  Tests; danach `npm run check:openapi`.
- Testdaten, Fixtures und Screenshots enthalten ausschließlich Fantasienamen und gezeichnete
  Porträts — niemals echte Personendaten oder Fotos.
- Commit-Nachrichten knapp und auf Deutsch.
- Ändert sich etwas, das Anwender sehen, das Handbuch in `docs/handbuch/` mitziehen und bei Bedarf
  `npm run docs:screenshots` ausführen.

## Datenschutz

Welche Daten SVWS Foto verarbeitet und wo sie gespeichert werden, beschreibt
[`docs/datenschutz.md`](docs/datenschutz.md). Der Text ist in die App eingebettet und auf dem
Anmeldebildschirm erreichbar.

## Lizenz

BSD-3-Clause, Copyright (c) 2026, Thomas Hann (Schulverwaltung NRW) — siehe [`LICENSE`](LICENSE). Hinweise zu
Drittkomponenten: [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).
