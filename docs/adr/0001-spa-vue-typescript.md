# ADR 0001: Single-Page-Application mit Vue 3 und TypeScript

## Status

Akzeptiert

## Kontext

SVWS Foto verwaltet Fotos von Schülerinnen, Schülern und Lehrkräften und speichert sie über die
REST-Schnittstelle des SVWS-Servers.

Die Anwendung besteht im Kern aus einer Oberfläche mit viel lokalem Zustand: eine gefilterte
Personenliste, eingelesene Bilddateien als Kacheln, vorgemerkte Zuordnungen, ein Bildeditor und
ein gebündeltes Speichern. Eine eigene Server-Komponente wird dafür nicht gebraucht — alle
fachlichen Daten liegen im SVWS-Server, die Bilddateien auf dem Rechner des Anwenders.

Die übrigen SVWS-Werkzeuge (z. B. SVWS-Import, SVWS-Prognos) sind als Single-Page-Application
mit Vue 3 und TypeScript gebaut. Wer an mehreren dieser Werkzeuge arbeitet, soll sich nicht in
einen weiteren Stack einarbeiten müssen.

## Entscheidung

- SVWS Foto ist eine **Single-Page-Application** ohne eigenes Backend.
- **Vue 3** mit Composition API (`<script setup lang="ts">`), **TypeScript** im Modus `strict`
  ohne `any`, **Vite** als Build-Werkzeug, **Vitest** für Tests.
- **PrimeVue** als Komponentenbibliothek; ausschlaggebend war die `DataTable` mit Sortierung,
  Auswahl und Kontextmenü für die Personenliste.
- Routing über **Hash-History** und `base: './'` in Vite, damit derselbe Build unter einem
  Unterpfad (`tools/foto/`), aus einem entpackten ZIP und per `file://` in der Desktop-Hülle läuft.

## Konsequenzen

- Dieselbe Toolchain wie die übrigen SVWS-Werkzeuge; Tests laufen ohne Browser in jsdom.
- Bildverarbeitung (Zuschnitt, Drehung, Skalierung, JPEG-Kodierung) und Gesichtserkennung laufen
  im Browser-Kontext über Canvas und WebAssembly. Das setzt einen aktuellen Chromium oder Firefox
  voraus.
- Alles, was nicht im Browser verfügbar ist (Kennwortablage, selbstsignierte Zertifikate, Lesen
  der `impressum.js` aus dem Programmordner), übernimmt eine dünne Desktop-Hülle
  (siehe [ADR 0002](0002-electron-statt-tauri.md) und [ADR 0003](0003-eine-codebasis-plattform-adapter.md)).
- Ohne Backend hält der Browser die Zugangsdaten während der Sitzung im Speicher
  (siehe [ADR 0006](0006-basic-auth-kennwortablage.md)).
