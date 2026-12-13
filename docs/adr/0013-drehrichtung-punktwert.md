# ADR 0013: Drehrichtung über den Punktwert der Gesichtserkennung

## Status

Akzeptiert

## Kontext

Die Stapelverarbeitung soll quer liegende Fotos ins Hochformat drehen. Ob nach links oder nach
rechts, sieht man dem Bild nicht an, und eine Konvention („Kameras kippen meist nach rechts“)
wäre geraten.

Die erste Fassung legte beide Drehungen der Gesichtserkennung vor und nahm an, ein gekipptes
Gesicht werde nicht erkannt. Im Einsatz drehte sie meistens falsch herum. Eine Messung mit
demselben Modell an 30 Testfotos zeigte, warum:

| Lage des Gesichts | Erkennung | Punktwert |
|---|---|---|
| aufrecht | immer | 0,95–0,98 |
| quer (90° gekippt) | immer | 0,77–0,89 |
| kopfüber (180° daneben) | immer | 0,53–0,74 |

BlazeFace erkennt Gesichter in **jeder** Lage. Auch die Gesichtsgröße trennt nicht (Anteil an
der Bildhöhe 0,28 gegenüber 0,31); eine Entscheidung danach lag bei 4 von 12 Fotos daneben.
Sauber trennt allein der **Punktwert**.

## Entscheidung

- Geprüft werden drei Lagen: **0°, 90° und 270°**. Die 0° gehört dazu, weil ein Querformat auch
  ein breiter Ausschnitt mit aufrecht stehender Person sein kann; dann gewinnt „nicht drehen“
  von selbst.
- Gerendert wird verkleinert (512 px); das Modell rechnet ohnehin auf 128 px herunter.
- Es gewinnt der höchste Punktwert, sofern er mindestens **0,03** Vorsprung vor dem nächsten hat
  (gemessener kleinster Vorsprung der richtigen Lage: 0,042). Sonst wird nicht gedreht, und der
  Dialog zählt das Foto als „Richtung unklar“.
- Treffer unter **4 %** der Bildhöhe zählen nicht; das sind Muster in Kleidung oder Hintergrund.
  Kamerafotos zeigen das Gesicht oft nur mit 5–8 % der Höhe, die Kachelsuche aus
  [ADR 0012](0012-gesichtserkennung-offline.md) findet sie auch im 512-px-Prüfbild.
- Geprüft wird mit **derselben Renderfunktion**, die später das Ergebnis erzeugt. Es gibt keine
  fest verdrahtete Drehrichtung.
- Hochformate werden nicht geprüft.
- Reihenfolge im Stapel: aufrichten → zuschneiden. Das Aufrichten wechselt den Pixelraum; ein
  vorher berechneter Ausschnitt wird verworfen.

## Konsequenzen

- Ergebnis über 90 Fälle (30 Fotos in beiden Kipprichtungen sowie als Querformat mit aufrechtem
  Gesicht): **90 richtig, 0 falsch, 0 unentschieden**.
- Ein Vorzeichen- oder Konventionsfehler ist ausgeschlossen, weil Prüfung und Ausführung dieselbe
  Funktion nutzen.
- Drei Erkennungsläufe je Querformat kosten Zeit; bei verkleinerter Darstellung ist das im Stapel
  vertretbar.
- Annahmen über das Verhalten des Modells werden gemessen, nicht unterstellt
  (siehe [ADR 0012](0012-gesichtserkennung-offline.md)).
