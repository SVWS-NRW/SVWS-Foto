# ADR 0011: Nicht-destruktive Bildbearbeitung in einem Renderdurchgang

## Status

Akzeptiert

## Kontext

Fotos werden zugeschnitten, gedreht, gerade gerückt und in Helligkeit, Kontrast, Sättigung und
Farbtemperatur korrigiert — einzeln im Editor oder für viele Fotos im Stapel. Kamerafotos haben
oft 12 bis 24 Megapixel. Jedes vollflächige Zwischenbild kostet bei dieser Größe viel Speicher,
und jede Zwischenkodierung als JPEG verliert Qualität.

## Entscheidung

- Eine Bearbeitung ist ein **Datensatz**, kein Bild: `PhotoEdit` beschreibt sie vollständig —
  grobe Drehung (0/90/180/270), Feinrotation (±15°), Zuschnitt (im Pixelraum des grob gedrehten
  Bildes), Seitenverhältnis sowie Helligkeit, Kontrast, Sättigung und Farbtemperatur
  (je −100…+100, 0 = unverändert). Neue Bearbeitungen entstehen nur über `createPhotoEdit()`.
- Das Original bleibt unverändert. **Angewandt wird erst beim Speichern**, und zwar gleich auf die
  Zielgröße.
- **`ImageRenderService` ist die einzige Stelle, die eine `PhotoEdit` anwendet** — für Vorschau
  und Export, für Editor und Stapel. Alles geschieht in **einem** Canvas-Durchgang über eine
  Transformationsmatrix (Skalierung, Zuschnitt-Versatz, Feinrotation um die Mitte des
  Ausschnitts, grobe Drehung um die Bildmitte); Helligkeit, Kontrast und Sättigung über
  `context.filter`. Nur die Farbtemperatur braucht einen Pixeldurchlauf, und der läuft auf dem
  bereits verkleinerten Bild. Erst danach wird einmal als JPEG kodiert.
- Feste Reihenfolge: Original → Drehung → Feinrotation → Zuschnitt → Farbkorrektur →
  Skalierung → Farbtemperatur → JPEG.
- Die **EXIF-Orientierung** wird an genau einer Stelle normalisiert (`decode-image.ts`); sonst
  käme die Drehung der Bearbeitung zur EXIF-Drehung hinzu.
- Die **Vorschau** im Editor ist ein Canvas, das aus einem einmal dekodierten `ImageBitmap`
  gezeichnet wird. Die Kacheln zeigen verkleinerte Vorschaubilder (240 px), die beim Einlesen
  entstehen.
- **Rückgängig/Wiederherstellen** speichert nur `PhotoEdit`-Zustände (höchstens 50);
  aufeinanderfolgende Änderungen am selben Regler bilden einen Schritt.
- Bearbeitete Fotos sind in der Oberfläche **orange** gekennzeichnet.

## Konsequenzen

- Eine Bearbeitung lässt sich jederzeit nachziehen oder verwerfen, ohne Qualitätsverlust.
- Automatische Schritte (Zuschnitt, Aufrichten, [ADR 0012](0012-gesichtserkennung-offline.md))
  erzeugen nur eine `PhotoEdit` und nutzen dieselbe Pipeline; es gibt keinen zweiten Renderpfad.
- Kein vollflächiges Zwischenbild: Auch große Fotos lassen sich im Stapel verarbeiten.
- Canvas und `createImageBitmap` fehlen in jsdom. Getestet werden Geometrie, Invarianten und
  Fehlerklassifizierung; das eigentliche Zeichnen ist nicht durch Unit-Tests abgedeckt.
- Eine Schärfung ist bewusst nicht enthalten: Sie hinge von der Auflösung ab, verließe als
  einziger Schritt den GPU-Pfad und würde beim Speichern samt Artefakten festgeschrieben.
