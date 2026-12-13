# ADR 0012: Gesichtserkennung offline mit MediaPipe

## Status

Akzeptiert

## Kontext

Für den automatischen Zuschnitt und das Aufrichten quer liegender Fotos muss die Anwendung das
Gesicht im Bild finden. Es handelt sich um Fotos von Kindern und Jugendlichen. Eine
Gesichtserkennung über einen Cloud-Dienst oder ein CDN kommt deshalb nicht in Frage: Die Bilder
dürfen das Gerät nicht verlassen, und zur Laufzeit soll keine Verbindung zu Dritten entstehen.

## Entscheidung

- Erkannt wird mit **MediaPipe BlazeFace** (`@mediapipe/tasks-vision`) als **WebAssembly im
  Browser-Kontext**. Es gibt keine Netzabfrage außer zum eigenen Server.
- Zwei Arten von Dateien, bewusst unterschiedlich behandelt:
  - Das **Modell** `vendor/mediapipe/blaze_face_short_range.tflite` (rund 224 KB) liegt im
    Repository.
  - Die **WASM-Runtime** (rund 21 MB) liegt nicht im Repository; sie stammt aus `node_modules`.
  - `scripts/copy-mediapipe-wasm.mjs` legt beides nach `public/mediapipe/` — als `postinstall`
    und vor `dev`/`build`. Nach einem frischen Klon genügt `npm install`. Die Dateien enden dort
    alle auf `.js`, auch die Binärdateien; warum, steht in
    [ADR 0018](0018-einbindung-svws-tools.md).
- MediaPipe wird erst bei Bedarf geladen (`import()`), und die Anwendung hält **einen** Detektor;
  parallele Aufrufe teilen sich denselben Ladevorgang.
- Die Erkennung liefert nur Daten (Gesichtsbox, Augenpunkte, Punktwert). Daraus berechnen reine
  Services einen Zuschnitt ([ADR 0014](0014-zuschnitt-geschaetzter-scheitel.md)) bzw. eine
  Drehung ([ADR 0013](0013-drehrichtung-punktwert.md)); das Ergebnis ist eine `PhotoEdit`
  ([ADR 0011](0011-nicht-destruktive-bearbeitung.md)).
- **Kleine Gesichter:** Das Kurzdistanz-Modell findet Gesichter unter etwa 12 % der Bildhöhe im
  Gesamtbild nicht — typisch für selbst aufgenommene Kamerafotos (gemessen: bei 6–11 % kein
  Treffer, ab 13 % zuverlässig). Findet das Gesamtbild nichts, sucht `FaceDetectionService` in
  überlappenden quadratischen Kacheln weiter (Kante ein Drittel der kurzen Seite, halbe
  Überlappung, je Kachel auf höchstens 256 px verkleinert). Die Treffer werden ins Gesamtbild
  zurückgerechnet und doppelte zusammengefasst (`FaceTilingService`). Bilder mit einem großen
  Gesicht kostet das nichts.
- „Kein Gesicht erkannt“ ist **kein Fehler**, sondern ein Ergebnis; der Ausschnitt bleibt dann
  unverändert. Überholte Läufe (der Anwender hat inzwischen weitergeklickt) schreiben nichts.

## Konsequenzen

- Bilder verlassen das Gerät nicht; das Datenschutzkapitel des Handbuchs kann das zusagen.
- Web-App und Desktop-App liefern die Runtime mit aus; das Web-App-ZIP wird dadurch größer.
- Der Modell-Wrapper ist in jsdom nicht lauffähig (WebGL/Canvas fehlen) und nur über Attrappen
  getestet. Fragen an das **Verhalten des Modells** lassen sich trotzdem messen: Dieselbe
  `.tflite`-Datei lässt sich außerhalb des Browsers laden. So entstanden die Messwerte in
  [ADR 0013](0013-drehrichtung-punktwert.md).
- Lizenzangaben für Modell und Runtime (Apache-2.0) stehen in `THIRD-PARTY-NOTICES.md`.
