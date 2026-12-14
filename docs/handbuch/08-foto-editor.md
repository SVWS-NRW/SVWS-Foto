# 8 · Bildeditor

[Zurück zur Übersicht](../index.md)

Im Bildeditor bearbeiten Sie ein einzelnes Foto: **zuschneiden, drehen, gerade rücken** und
**Helligkeit, Kontrast, Sättigung und Farbtemperatur** einstellen.

Die Bearbeitung ist **nicht-destruktiv**: Das Originalbild bleibt unverändert. Gespeichert werden
nur die Einstellungen; **erst beim Übertragen in die Datenbank** wird daraus das fertige Foto
gerechnet. Solange die Fotos geladen sind, können Sie jederzeit zurück.

![Bildeditor mit Zuschnitt-Rahmen links, Ergebnis-Vorschau rechts und den vier Reglern darunter](../assets/08-foto-editor.png)

## Editor öffnen

Im Foto-Bereich rechts: **Rechtsklick** auf eine Kachel → **„Foto bearbeiten…“**.

Für ein **bereits gespeichertes** Foto geht es auch direkt aus der Schülerliste links:
**Rechtsklick** auf die Zeile → **„Gespeichertes Foto bearbeiten…“** oder **Doppelklick** auf die
Vorschau „Gespeichertes Foto“. Dann schreibt **Übernehmen** das Ergebnis sofort für diese eine
Person zurück — ohne Kachelansicht und ohne Sammel-Speichern
(siehe [Kapitel 5](05-schuelerliste-filter.md#ein-gespeichertes-foto-direkt-bearbeiten)).

## Aufbau

Oben nebeneinander zwei Karten — links **Original** (der Zuschnitt-Rahmen), rechts **Ergebnis**
(die Vorschau) —, darunter über die volle Breite die **Regler**. Das Ergebnis zeigt jederzeit, was
beim Speichern herauskommt.

## Werkzeugleiste

| Werkzeug | Funktion |
|---|---|
| **3:4 / Quadrat** | Seitenverhältnis des Ausschnitts. **3:4** ist das übliche Hochformat für Ausweise. |
| **Drehen** | Dreht das Bild um 90°. Der Ausschnitt wird dabei zurückgesetzt. |
| **−5° −1° +1° +5°** | **Gerade rücken** (Feinrotation) für schief aufgenommene Fotos, bis ±15°. Ein Klick auf die Gradanzeige daneben setzt sie wieder auf 0°. |
| **Eng / Locker** | Rahmung für den Auto-Zuschnitt (siehe unten). |
| **Auto-Zuschnitt** | Erkennt das Gesicht und legt den Ausschnitt darum. |
| **Rückgängig / Wiederherstellen** | Schritt für Schritt durch alle Änderungen. |
| **Ausschnitt: … px** | Auflösung des gewählten Ausschnitts (längere Seite). |

Den Rahmen selbst verschieben Sie mit der Maus und ziehen ihn an den Ecken größer oder kleiner. Das
gewählte Seitenverhältnis bleibt dabei erhalten, und der Rahmen verlässt das Bild nicht.

## Bildkorrekturen

Vier Regler, alle mit derselben Bedeutung: **0 = unverändert**, nach links in die eine, nach
rechts in die andere Richtung.

| Regler | nach links | nach rechts |
|---|---|---|
| **Helligkeit** | dunkler | heller |
| **Kontrast** | flauer | kräftiger |
| **Sättigung** | entsättigt bis grau | kräftigere Farben |
| **Farbtemperatur** | kühler (bläulich) | wärmer (rötlich) |

Die Regler stellen Sie von Hand ein; SVWS Foto schlägt keine Werte vor. Das Ergebnis sehen Sie
sofort in der Vorschau rechts.

**„Korrekturen zurücksetzen“** stellt nur die vier Regler auf 0 — Ausschnitt und Drehung bleiben.

> [!TIP]
> **Nur die Vorschau zeigt die Bearbeitung:** Der Zuschnitt-Rahmen links zeigt das Bild
> **unverändert** — er dient dem Wählen des Ausschnitts. Drehung, Gerade-Rücken und alle
> Bildkorrekturen sehen Sie in der **Ergebnis-Vorschau** rechts; sie entspricht genau dem, was
> gespeichert wird.

## Auflösungs-Warnung

Wird der Ausschnitt **kleiner** als die eingestellte Zielgröße (siehe
[Einstellungen](12-einstellungen.md#zielgröße)), erscheint ein Warnhinweis: Das Foto müsste beim
Speichern hochgerechnet werden und würde dadurch **unschärfer**. Wählen Sie dann einen größeren
Ausschnitt oder ein höher aufgelöstes Original.

## Abschließen

- **Übernehmen** — speichert die Bearbeitung (nicht-destruktiv). Die Kachel erhält einen **orangen
  Stift** als Kennzeichnung, und die Vorschau zeigt das Ergebnis.
- **Abbrechen** — schließt den Editor, ohne etwas zu ändern.
- **Bild zurücksetzen** — stellt den Stand her, mit dem der Editor geöffnet wurde. Auch das lässt
  sich mit **Rückgängig** wieder aufheben.
- **Bearbeitung verwerfen** — entfernt die Bearbeitung ganz; das Foto ist wieder im Urzustand.

Eine bereits vorgenommene Bearbeitung lässt sich auch später über das Kontextmenü der Kachel
entfernen: **Rechtsklick → „Bearbeitung zurücksetzen“**.

> [!TIP]
> **Erst beim Speichern „echt“:** Solange Sie nicht speichern, bleibt das Original unangetastet.
> Zuschnitt, Drehung und Korrekturen werden erst beim
> [Übertragen in die Datenbank](10-speichern.md) gerechnet.

## Automatischer Zuschnitt (Gesichtserkennung)

Der **Auto-Zuschnitt** erkennt das Gesicht im Foto und legt den Ausschnitt passend darum. Zwei
Rahmungen stehen zur Wahl:

- **Eng** — engerer Ausschnitt, typisch für Passbilder.
- **Locker** — etwas mehr Rand um Kopf und Schultern.

Beide lassen über dem Kopf bewusst Luft: Die Gesichtserkennung erfasst das Gesicht etwa **von der
Stirn bis zum Kinn** — die Haare gehören nicht dazu und werden zusätzlich eingerechnet. Reicht das
Foto nach oben nicht weiter, nutzt der Ausschnitt so viel, wie vorhanden ist.

Auch ein kleines Gesicht in einem großen Kamerabild — etwa eine selbst aufgenommene Halbtotale —
wird gefunden; die Erkennung sucht dann Bildausschnitt für Bildausschnitt und braucht dafür etwas
länger.

Wird kein Gesicht erkannt, bleibt der Ausschnitt unverändert und Sie bekommen einen Hinweis — das
Foto lässt sich dann von Hand zuschneiden.

Die Gesichtserkennung läuft **vollständig auf Ihrem Rechner**. Es wird kein Bild an einen Dienst im
Internet gesendet.

## Stapelverarbeitung

Aufrichten und Auto-Zuschnitt gibt es auch für **viele Fotos auf einmal** — Schaltfläche
**„Auto-Bearbeitung“** in der Foto-Werkzeugleiste.

Im Dialog wählen Sie, was geschehen soll:

- **Querformat aufrichten** — quer liegende Fotos ins Hochformat drehen.
- **Ausschnitt automatisch setzen** — Auto-Zuschnitt mit der gewählten Rahmung (Eng/Locker).

Beides ist einzeln oder gemeinsam wählbar und läuft in dieser Reihenfolge: **erst aufrichten, dann
zuschneiden**. So bezieht sich der Ausschnitt auf das aufgerichtete Bild.

![Dialog „Stapelverarbeitung“ mit beiden Schritten, Rahmen „Eng“ und dem Ergebnis des Laufs: acht Fotos zugeschnitten](../assets/08-stapelverarbeitung.png)

**Umfang:** Sind vor dem Öffnen des Dialogs mehrere Kacheln markiert, wirkt der Lauf nur auf diese,
sonst auf alle geladenen Fotos. Der Dialog nennt die Anzahl.

Nach dem Lauf steht im Dialog (und kurz als Meldung oben rechts), wie viele Fotos aufgerichtet und
zugeschnitten wurden, bei wie vielen die
Richtung unklar blieb oder kein Gesicht erkannt wurde und wie viele Fehler auftraten. Alles bleibt
**nicht-destruktiv** — jedes Foto lässt sich anschließend einzeln im Editor nachziehen oder ganz
zurücksetzen.

### Woher weiß das Programm, wohin es drehen muss?

Ein quer liegendes Foto kann nach links oder nach rechts gekippt sein — dem Bild selbst sieht man
das nicht an. Das Programm probiert deshalb **alle drei Möglichkeiten** aus (so lassen, nach links,
nach rechts) und legt jede der Gesichtserkennung vor. Diese meldet zu jedem gefundenen Gesicht,
**wie sicher** sie sich ist, und dieser Wert ist bei einem aufrecht stehenden Gesicht deutlich
höher als bei einem gekippten. Die Lage mit dem höchsten Wert gewinnt.

Dass „so lassen“ mitspielt, ist Absicht: Ein Querformat muss nicht falsch gehalten worden sein — es
kann auch ein breiter Ausschnitt mit aufrecht stehender Person sein. Dann wird nicht gedreht.

Liegen die Werte dicht beieinander, entscheidet das Programm **nicht** und lässt das Foto, wie es
ist — ein falsch herum gedrehtes Foto fiele später kaum noch auf, ein quer liegendes dagegen
sofort. Der Dialog zählt diese Fälle als **„Richtung unklar“**; sie lassen sich im Editor mit einem
Klick drehen.

Hochformate werden gar nicht erst geprüft.

> [!NOTE]
> **Was die Automatik nicht macht:** Sie verändert weder Belichtung noch Farben und schärft nicht
> nach. Dafür sind die Regler im Editor da.
