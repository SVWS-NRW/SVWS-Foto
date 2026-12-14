# ADR 0014: Zuschnitt über den geschätzten Scheitel

## Status

Akzeptiert

## Kontext

Der automatische Zuschnitt legt einen Rahmen im Seitenverhältnis 3:4 (oder 1:1) um das erkannte
Gesicht. Die Gesichtsbox von BlazeFace enthält **keine Haare**, und wo sie oben endet, schwankt
von Foto zu Foto (mal an der Stirn, mal an den Brauen). Ein fester Zuschlag auf die Box reichte
deshalb zweimal nicht: Bei manchen Fotos wurde der Kopf oben angeschnitten.

Dieselbe Person füllt je nach Aufnahme ganz unterschiedlich viel Fläche; Zugaben in Pixeln
passen deshalb nie.

## Entscheidung

- Die **Oberkante** des Rahmens ist die höchste von drei Vorgaben:
  1. aus der Augenlinie und der gewünschten Lage der Augen im Bild,
  2. Luft über dem **geschätzten Scheitel**,
  3. eine feste Mindestluft über der Gesichtsbox.
- Den Scheitel schätzt `FaceCropService` aus Augenlinie und Kinn: Die Augen liegen etwa auf halber
  Kopfhöhe, der Abstand Augen–Scheitel entspricht also dem Abstand Augen–Kinn. Das passt sich der
  einzelnen Aufnahme an, statt eine Boxgeometrie zu unterstellen.
- Alle Zugaben sind **relativ zur Gesichts- bzw. Kopfhöhe**, nie in Pixeln.
- Zwei Rahmungen: **Eng** (Passbild) und **Locker** (mehr Rand um Kopf und Schultern).
- **Erst einpassen, dann positionieren:** Der Wunschrahmen wird zuerst seitenverhältnistreu auf
  das Bild verkleinert und danach an der Augenlinie ausgerichtet. Andersherum ging die
  Ausrichtung beim Verkleinern verloren.
- Nur der Mittelpunkt der Augenpunkte zählt; welcher Punkt links und welcher rechts ist, ist nicht
  verlässlich dokumentiert. Fehlen die Augenpunkte, gilt als Annahme eine Augenlinie bei 45 % der
  Boxhöhe.
- Reicht das Foto nach oben nicht weiter, nutzt der Rahmen, was vorhanden ist.

## Konsequenzen

- Der Kopf wird bei unterschiedlichen Aufnahmeabständen und Frisuren nicht mehr angeschnitten.
- Die Geometrie ist reine Rechnung (`FaceCropService`) und vollständig unit-getestet; das Modell
  liefert nur die Eingangsdaten.
- Das Ergebnis ist ein Vorschlag in einer `PhotoEdit` und lässt sich im Editor von Hand
  nachziehen ([ADR 0011](0011-nicht-destruktive-bearbeitung.md)).
