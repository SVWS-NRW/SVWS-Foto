# 11 · Fotos verkleinern (Stapelverarbeitung)

[Zurück zur Übersicht](../index.md)

Wenn Sie **viele große Kamerafotos** (mehrere Megabyte pro Bild) haben, kann das Laden und Anzeigen
im Programm langsam werden. Mit der **Stapel-Verkleinerung** verkleinern Sie einen ganzen Ordner
vorab.

> [!NOTE]
> **Wozu?** Kleinere Bilddateien laden und scrollen deutlich schneller. Für das eigentliche
> Speichern im SVWS-Server verkleinert das Programm ohnehin automatisch — die Stapel-Verkleinerung
> dient vor allem der **Vorab-Beschleunigung** großer Fotomengen.

![Dialog „Fotos verkleinern (Stapelverarbeitung)“ mit Quell- und Zielordner](../assets/11-verkleinern.png)

## Dialog öffnen

In der **Foto-Werkzeugleiste** (Modus *Importieren*) auf **„Verkleinern“** klicken.

## Ablauf

1. **Quellordner…** wählen (mit den Originalfotos).
2. **Zielordner…** wählen (dorthin werden die verkleinerten Kopien geschrieben — siehe
   [unten](#zielordner-oder-zip-datei)).
3. Der Dialog zeigt die **Anzahl** der zu verarbeitenden Bilder und warnt, falls im Zielordner
   **gleichnamige Dateien überschrieben** würden.
4. Auf **„Verkleinern“** klicken. Ein Fortschrittsbalken läuft; danach steht die Anzahl der
   verkleinerten und ggf. übersprungenen Dateien.

Die Verkleinerung nutzt dieselbe **Zielgröße** wie das Speichern (siehe
[Einstellungen](12-einstellungen.md#zielgröße)).

## Zielordner oder ZIP-Datei

Wohin die verkleinerten Fotos geschrieben werden, hängt davon ab, wo SVWS Foto läuft:

| Umgebung | Ergebnis |
|---|---|
| Desktop-App, Chrome, Edge | Die Fotos werden **direkt in den gewählten Zielordner** geschrieben. Chrome und Edge fragen beim Wählen, ob die Seite in diesen Ordner schreiben darf. |
| Firefox (und andere Browser ohne Ordnerzugriff) | Ein Zielordner lässt sich nicht wählen. Stattdessen entsteht eine **ZIP-Datei** `verkleinert.zip`, die nach dem Lauf heruntergeladen wird. |

Im ZIP-Fall entpacken Sie die Datei anschließend in einen Ordner Ihrer Wahl. Eine Warnung zu
überschriebenen Dateien gibt es dabei nicht, weil das Programm den späteren Ablageort nicht kennt.

## Wichtige Hinweise

> [!WARNING]
> **Überschreiben:** Die Verkleinerung löscht **nichts**. Gleichnamige Dateien im Zielordner werden
> aber **überschrieben** — der Dialog weist vorher darauf hin.

- Verarbeitet werden nur **JPG/JPEG**- und **PNG**-Dateien des Quellordners (ohne Unterordner).
- Die Ergebnisse sind immer JPEG: Aus `foto.png` wird `foto.jpg`. Gibt es daneben schon eine
  `foto.jpg` im Quellordner, heißt die Kopie `foto_png.jpg`. Eine `Bildimport.txt`, die die
  PNG-Namen nennt, passt dann nicht mehr zu den Kopien.
- Die Originale im **Quellordner** bleiben unverändert.
- Anschließend können Sie den **Zielordner** wie gewohnt über **„Ordner…“** einlesen.
