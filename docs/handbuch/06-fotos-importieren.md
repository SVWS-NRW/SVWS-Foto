# 6 · Fotos importieren

[Zurück zur Übersicht](../index.md)

Fotos gelangen auf zwei Wegen ins Programm: aus einem **Ordner** oder direkt per **Webcam**. Dieses
Kapitel behandelt den Ordner-Import; zur Webcam siehe [Kapitel 9](09-webcam.md).

![Foto-Bereich nach dem Einlesen eines Beispielordners: noch nicht zugeordnete Kacheln mit Dateinamen](../assets/06-fotos-importieren.png)

## Importieren oder Bearbeiten

Ganz oben im Foto-Bereich schalten Sie zwischen zwei Arbeitsmodi um:

- **Importieren** — neue Fotos einlesen und zuordnen (dieses Kapitel).
- **Bearbeiten** — die bereits **im SVWS-Server gespeicherten** Fotos der aktuell gefilterten
  Liste laden und nachbearbeiten (siehe [unten](#bereits-gespeicherte-fotos-bearbeiten)).

## Modus wählen

Rechts neben dem Umschalter wählen Sie den **Modus**. Er bestimmt, ob und wie die Fotos
automatisch zugeordnet werden:

| Modus | Bedeutung |
|---|---|
| **Manuell zuordnen** | Fotos werden nur eingelesen, die Zuordnung machen Sie selbst. |
| **Bildimport.txt (automatisch)** | Ordnet über eine Liste `Bildimport.txt` im selben Ordner zu. |
| **Dateiname = Schüler-ID** | Der Dateiname (ohne Endung) wird als interne Schüler-ID gelesen. |
| **meta.xml (Fotografen-CD)** | Ordnet über Name, Vorname und Geburtsdatum aus einer `meta.xml` zu. |
| **Webcam-Aufnahme** | Kein Ordner-Import, sondern Live-Aufnahme ([Kapitel 9](09-webcam.md)). |

Die automatischen Verfahren sind in
[Kapitel 7 · Fotos zuordnen](07-zuordnen.md#automatische-zuordnung) beschrieben.

## Ordner einlesen

1. Modus wählen (für reines Einlesen: **Manuell**).
2. Auf **„Ordner…“** klicken.
3. Im Dialog den Ordner mit den Bilddateien auswählen.

Das Programm liest alle **JPG/JPEG**- und **PNG**-Dateien des Ordners ein (ohne Unterordner) und zeigt sie als
**Kacheln**, nach Dateiname sortiert. Eine kurze Anzeige **„Vorschauen werden erzeugt…“**
informiert über den Fortschritt — dabei werden verkleinerte Vorschauen berechnet, damit das
Scrollen flüssig bleibt.

> [!NOTE]
> **Unterstützte Dateien:** Eingelesen werden **`.jpg`**, **`.jpeg`** und **`.png`**. Andere Formate werden
> übersprungen; findet sich kein passendes Bild, erscheint ein Hinweis. Gespeichert wird immer als JPEG,
> durchsichtige Flächen werden dabei weiß. Die Begleitdateien `Bildimport.txt` und `meta.xml` im selben Ordner werden für die
> automatische Zuordnung mitgelesen.

## Die Kachelansicht

Jede Kachel zeigt das Foto sowie einen Statuspunkt und die Beschriftung:

- **roter Punkt / Dateiname** — noch **nicht** zugeordnet.
- **grüner Punkt und Häkchen / „Nachname, Vorname“** — **zugeordnet**.
- **oranger Stift** — Foto wurde im Editor **bearbeitet** ([Kapitel 8](08-foto-editor.md)).

## Neuen Ordner laden

Ein erneuter Klick auf **„Ordner…“** ersetzt die aktuellen Kacheln durch den neuen Ordnerinhalt.
Bereits vorgemerkte, aber **noch nicht gespeicherte** Zuordnungen gehen dabei verloren — speichern
Sie also vorher, wenn nötig ([Kapitel 10](10-speichern.md)).

## Ordnerauswahl in Desktop-App und Browser

- In der **Desktop-App** sowie in **Chrome und Edge** öffnet sich der Ordnerdialog des
  Betriebssystems. Der Browser fragt danach, ob die Seite die Dateien sehen darf — das bestätigen.
- In **Firefox** erscheint die Ordnerauswahl des Browsers. Manche Browser sprechen dabei vom
  „Hochladen“ — das ist ihre Standardformulierung für jede Ordnerfreigabe. Die Dateien werden
  **nur lokal gelesen** und nicht hochgeladen.

Falls die Schaltfläche scheinbar nichts tut, siehe
[Fehlerbehebung](14-fehlerbehebung.md#die-schaltfläche-ordner-tut-nichts).

## Bereits gespeicherte Fotos bearbeiten

Manchmal möchten Sie nicht neue Fotos einlesen, sondern **vorhandene** Fotos nachbessern (z. B.
enger zuschneiden). Dafür gibt es den Modus **Bearbeiten**.

![Bearbeiten-Modus mit den gespeicherten Fotos der gefilterten Liste als Kacheln](../assets/06-fotos-importieren-bearbeiten.png)

1. Links in der **Schülerliste** den gewünschten Ausschnitt einstellen (z. B. eine Klasse filtern).
2. Rechts oben auf **Bearbeiten** umschalten.
3. Auf **„Fotos laden“** klicken. Das Programm lädt die **gespeicherten** Fotos genau dieser
   Personen als Kacheln (nur wer bereits ein Foto hat). Die Kacheln stehen **alphabetisch nach
   Nachname**, also in derselben Reihenfolge wie die Liste daneben.
4. Fotos wie gewohnt bearbeiten — Doppelklick bzw. Rechtsklick → **„Foto bearbeiten…“**
   ([Kapitel 8](08-foto-editor.md)) oder die **Auto-Bearbeitung** über alle geladenen Fotos
   ([Stapelverarbeitung](08-foto-editor.md#stapelverarbeitung)).
5. Mit **„In Datenbank übertragen“** speichern.

> [!NOTE]
> **Es werden nur Änderungen gespeichert:** Im Bearbeiten-Modus schreibt „In Datenbank übertragen“
> ausschließlich die Fotos zurück, die Sie tatsächlich **bearbeitet** oder **entkoppelt** haben.
> Der Zähler an der Schaltfläche zeigt die Anzahl der ausstehenden Änderungen.

> [!TIP]
> **Beide Listen laufen mit:** Klicken Sie links auf eine Zeile, springt die Kachelliste zum
> passenden Foto — und umgekehrt. Der **Doppelklick** auf eine Kachel öffnet hier den **Editor**
> (im Import-Modus hebt er dagegen die Zuordnung auf). Zum Entkoppeln gibt es das Rechtsklick-Menü.

> [!TIP]
> **Filter geändert = neu laden:** Ändern Sie den Filter der linken Liste, wird die rechte Seite
> **zurückgesetzt**, damit nie Fotos einer nicht mehr passenden Auswahl stehen bleiben. Klicken Sie
> dann erneut auf **„Fotos laden“**.

### Foto entkoppeln (löschen)

Im Bearbeiten-Modus können Sie das gespeicherte Foto einer Person **entfernen**:

- **Einzeln:** Rechtsklick auf die Kachel → **„Foto entkoppeln (löschen)“**.
- **Alle geladenen:** Schaltfläche **„Alle entkoppeln“** in der Werkzeugleiste (mit Rückfrage).

Entkoppelte Fotos erkennen Sie am **roten Minus** statt des grünen Hakens — an der Kachel und in
der Spalte „Zuord.“ der Liste; der Statuspunkt wird rot. Die Werkzeugleiste zählt bearbeitete und
entkoppelte Fotos getrennt.

![Bearbeiten-Modus: acht automatisch zugeschnittene Fotos mit orangem Stift, eines davon mit rotem Minus entkoppelt](../assets/06-entkoppeln.png)
 Erst mit **„In Datenbank übertragen“** wird das Foto tatsächlich
gelöscht. Über Rechtsklick → **„Entkopplung aufheben“** nehmen Sie die Markierung vor dem
Speichern zurück.
