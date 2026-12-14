# ADR 0003: Eine Codebasis, Plattform-Adapter und Web-App

## Status

Akzeptiert

## Kontext

SVWS Foto wird in zwei Formen ausgeliefert: als Desktop-App (Electron) und als Web-App
(`svws-foto-<version>-webserver.zip`), die auch als Teil der SVWS-Werkzeugsammlung unter
`tools/foto/` laufen soll. Beide Formen sollen denselben Funktionsumfang haben und nicht
auseinanderlaufen.

Die Unterschiede zwischen den Umgebungen sind klein, aber real:

| Fähigkeit | Chrome, Edge, Electron | Firefox, Safari |
|---|---|---|
| Ordner lesen | File System Access API | `<input webkitdirectory>` |
| In einen Ordner schreiben | File System Access API | nicht möglich |
| Einzelne Datei speichern | Speichern-Dialog | Download |
| Kennwort sicher ablegen | nur Electron (`safeStorage`) | nicht möglich |

## Entscheidung

- **Ein Build, zwei Auslieferungen.** Der Vite-Build in `dist/` ist zugleich Inhalt der
  Desktop-App und des Web-App-ZIPs.
- Alle Plattformunterschiede liegen in **Adaptern unter `src/shared/platform/`**. Das ist die
  einzige Stelle im Code, die `window.svwsFoto`, die File System Access API oder `localStorage`
  anfasst — mit einer bewussten Ausnahme: Das Farbschema (`useTheme` und das Inline-Skript in
  `index.html`) liest und schreibt `localStorage` direkt und synchron. Nur so steht das Schema
  vor dem ersten Zeichnen fest und die Seite blitzt nicht hell auf; über den Adapter käme es
  erst nach dem Laden der Anwendung.
  - `BrowserFilesService` — Ordner lesen, Zielordner öffnen, Datei speichern. Ohne
    File System Access API liefert er einen `ZipFolderWriter`, der die Ergebnisse als ZIP
    herunterlädt; ein Abbruch der Auswahl ist kein Fehler, sondern `null`.
  - `LocalSettingsStorage` — Einstellungen in `localStorage`, in beiden Formen.
  - Geheimnisablage — in Electron die Brücke zu `safeStorage`, im Browser eine wirkungslose
    Ablage, die nichts speichert.
  - `platform.ts` — Fabrik, die je Umgebung den passenden Adapter liefert.
- Komponenten, Composables und Services sprechen nur mit den Schnittstellen aus
  `platform.types.ts`. Kein Feature fragt selbst, ob es in Electron läuft; wo die Oberfläche
  eine Option ausblendet (z. B. „Kennwort merken“), bekommt sie das als Wert geliefert.
- Die Serveradresse bleibt frei eingebbar. Wird die Web-App über `http` oder `https`
  ausgeliefert und ist noch nichts gespeichert, ist die eigene Herkunft
  (`window.location.origin`) vorausgefüllt — der Browser lässt ohnehin nur diesen Server zu.

## Konsequenzen

- Web- und Desktop-Version teilen jeden fachlichen Codepfad; neue Funktionen landen automatisch
  in beiden.
- In Firefox entsteht beim Stapel-Verkleinern ein ZIP statt eines beschriebenen Ordners. Das ist
  gewollt und im Handbuch beschrieben.
- Im Browser greift die Same-Origin-Policy: Die Web-App erreicht einen SVWS-Server nur, wenn sie
  vom selben Ursprung ausgeliefert wird (z. B. als Werkzeug auf dem SVWS-Server) und dessen
  Zertifikat im Browser akzeptiert ist. Für einen fremden Server ist die Desktop-App der Weg.
- Adapter sind einzeln testbar; die Tests ersetzen die Browser-APIs durch Attrappen.
