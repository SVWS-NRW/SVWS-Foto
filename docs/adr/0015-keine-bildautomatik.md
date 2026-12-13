# ADR 0015: Keine automatische Belichtungs- und Farbkorrektur

## Status

Akzeptiert

## Kontext

Eine frühere Fassung hatte neben dem automatischen Zuschnitt eine **Bildautomatik**: Sie maß ein
Foto aus und schlug Werte für Helligkeit, Kontrast, Sättigung und Farbtemperatur vor, im Editor
und als Stapelverarbeitung. Sie wurde in drei Anläufen entwickelt und an 30 Testfotos gemessen.

**Helligkeit und Kontrast**

| Anlauf | Verfahren | Befund |
|---|---|---|
| 1 | feste Zielwerte (mittlere Helligkeit auf Mittelgrau) | Ein korrekt belichtetes Foto vor hellem Grund (Median 0,72) wurde um 20 Punkte abgedunkelt |
| 2 | Totzonen: nur korrigieren, wenn ein Wert sein Band verlässt | Bei 29 von 30 Fotos geschah nichts; vor dunklem Grund wurde das Bild dunkler, weil Kontrast um Mittelgrau dreht |
| 3 | Tonwertspreizung: Schwarz- und Weißpunkt zu 40 % auf 0 und 1 | Jedes Foto bekam eine Korrektur; die Gesichtsmitte stieg im Median von 0,571 auf 0,609, ausgefressene Lichter höchstens 0,07 % der Fläche |

**Farbtemperatur (Weißabgleich)**

27 der 30 Testfotos stehen vor einem farbigen (blaugrauen) Hintergrund. Farbiger Hintergrund und
farbiges Licht sind aus dem Bild allein nicht zu unterscheiden. Beide geprüften Bezugsgrößen
versagten:

| Bezug | echter Stich (aufgeprägt −0,20) | einwandfreies Foto |
|---|---|---|
| Weißpunkt (hellste Pixel) | misst −0,208 | meldet bis ±0,25 — sieht überall einen Stich |
| nur „graue“ Pixel (Sättigung ≤ 0,15) | misst −0,083, ab Stärke 0,35 gar nichts | ±0,13 |

Die Grau-Auswahl schließt genau die Pixel aus, die ein Stich verfärbt: Sie meldete bei guten
Fotos kleine Korrekturen und schwieg bei verfärbten. Der Weißabgleich war deshalb schon vorher aus
der Automatik herausgenommen.

## Entscheidung

Die automatische Belichtungs- und Farbkorrektur **entfällt** — im Editor, in der
Stapelverarbeitung und beim Import. Die **manuellen Regler** (Helligkeit, Kontrast, Sättigung,
Farbtemperatur) bleiben. Automatischer Zuschnitt und Aufrichten sind nicht betroffen
([ADR 0013](0013-drehrichtung-punktwert.md), [ADR 0014](0014-zuschnitt-geschaetzter-scheitel.md)).

Gründe:

- **Der Nutzen ist klein.** Der beste Anlauf hob die Gesichtsmitte im Median um rund vier
  Prozentpunkte. Für Fotos, die meist von einem Schulfotografen kommen, ist das selten der
  Unterschied zwischen brauchbar und unbrauchbar.
- **Die Wirkung hängt vom Hintergrund ab**, und der wechselt mit Fotograf und Aufnahmeort. Zwei
  von drei Anläufen waren plausibel und trotzdem falsch; jede weitere Schule bringt neue
  Hintergründe.
- **Der sichtbarste Fehler ist nicht entscheidbar.** Ein falscher Weißabgleich trifft die
  Hautfarbe. Ohne Zusatzwissen lässt er sich aus dem Bild nicht ableiten.
- **Eine Automatik ist schwer zu beurteilen.** Im Stapel prüft niemand 300 Fotos einzeln; ein
  Vorschlag, der manchmal schadet, richtet unbemerkt mehr an als ein Regler, den man bewusst
  bedient.
- **Weniger Code.** Analyse, Kalibrierung und Regressionstabellen mussten gepflegt werden, ohne
  dass ihr Ergebnis die Anwendung trug.

## Konsequenzen

- Bildkorrekturen sind ausschließlich Handarbeit; der Editor zeigt das Ergebnis vor dem Speichern.
- Die Stapelverarbeitung bietet nur noch Aufrichten und Zuschnitt an.
- Wer eine Automatik wieder einführen möchte, braucht einen belastbaren Bezug. Der einzige
  erkennbare Weg wäre ein Hautton aus der ohnehin vorhandenen Gesichtsbox; er würde die
  Bildkorrektur aber an das Gesichtsmodell koppeln. Vorher an einem Testbestand messen und die
  Ergebnisse ansehen, nicht nur Kennzahlen vergleichen.
