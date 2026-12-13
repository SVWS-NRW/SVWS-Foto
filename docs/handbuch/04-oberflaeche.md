# 4 · Die Programmoberfläche

[Zurück zur Übersicht](../index.md)

Nach der Anmeldung sehen Sie den **Arbeitsbereich**: eine **Kopfzeile** oben, zwei
nebeneinanderliegende Bereiche in der Mitte und eine **Statusleiste** unten.

![Arbeitsbereich mit Kopfzeile, Schülerliste der Klasse 5a links, markierter Zeile mit gespeichertem Foto und Foto-Bereich rechts](../assets/04-oberflaeche.png)

## Kopfzeile (oben)

- **Links:** das Logo und der Programmname **SVWS Foto**.
- **Rechts** zuerst der **Personenkreis** — **Schüler** oder **Lehrkräfte**. Er bestimmt, wessen
  Fotos Sie gerade bearbeiten; siehe [Kapitel 15](15-lehrermodus.md).
- **Rechts** daneben die Schaltflächen:
  - **Helles / Dunkles Design** (Sonne bzw. Mond) — schaltet das Erscheinungsbild um.
  - **Einstellungen** (Zahnrad) — [Kapitel 12](12-einstellungen.md).
  - **Über diese Software** (Info-Symbol) — Version und Links zum Projekt.
  - **Abmelden** — zurück zum Anmeldebildschirm.

> [!TIP]
> **Helles und dunkles Design:** Das Programm startet im Design des Betriebssystems. Über die
> Sonne/Mond-Schaltfläche (in der Kopfzeile und auf dem Anmeldebildschirm) lässt es sich fest
> umschalten; die Wahl wird gespeichert.

## Statusleiste (unten)

- **Links:** die **Schulbezeichnung**.
- **Rechts:** **Nur-Lese-Modus** (nur ohne Schreibrecht **im gerade gewählten Personenkreis**) und
  der angemeldete **Benutzer**.

## Linker Bereich — Personenliste

Der Kopf des linken Bereichs ist dreigeteilt:

1. **Filter** (untereinander): Namenssuche mit Zurücksetzen-Knopf, die Schalter **„Liste aus
   Fotos“** und **„Alle Schüler“**, danach Status, Jahrgang, Klasse und Kurs.
2. **Gespeichertes Foto** — das aktuell im SVWS-Server hinterlegte Foto der markierten Person.
3. **Neues Foto** — das in dieser Sitzung zugeordnete (noch nicht gespeicherte) Foto.

Ist kein Foto vorhanden, erscheint statt des Bildes eine **Silhouette**.

Darunter die **Tabelle** mit den Spalten *Nachname*, *Vorname*, *Klasse*, *Zuord.* (Foto-Symbol mit Haken), *Foto*
(Statuspunkt) und *Einw.* (Einwilligung). Ganz unten die **Trefferanzahl** und die Schaltfläche
**„Fotos der Filterung löschen…“**.

Mehr dazu in [Kapitel 5 · Schülerliste und Filter](05-schuelerliste-filter.md).

## Rechter Bereich — Fotos

Ganz oben schalten Sie zwischen zwei **Arbeitsmodi** um:

- **Importieren** — neue Fotos aus einem Ordner oder per Webcam einlesen und den Personen zuordnen.
  Werkzeugleiste: **Modus-Auswahl** (Manuell, Bildimport.txt, Dateiname = ID, meta.xml, Webcam),
  **„Ordner…“**, **„Alle aufheben“**, **„Auto-Bearbeitung“**, **„Verkleinern“**,
  **„Zurücksetzen“**, **„Nur bearbeitete“** und **„In Datenbank übertragen“**.
- **Bearbeiten** — die bereits im SVWS-Server **gespeicherten** Fotos der aktuell gefilterten
  Liste über **„Fotos laden“** holen und nachträglich zuschneiden, drehen oder **entkoppeln**
  (löschen). Werkzeugleiste: **„Fotos laden“**, **„Auto-Bearbeitung“**, **„Alle entkoppeln“** und
  **„In Datenbank übertragen“**. **„Ordner…“** und **„Verkleinern“** gibt es hier nicht.

Hinter **„Auto-Bearbeitung“** stecken das Aufrichten quer liegender Fotos und der automatische
Zuschnitt — einzeln oder gemeinsam wählbar ([Kapitel 8](08-foto-editor.md#stapelverarbeitung)).
**„Zurücksetzen“** verwirft Ordner, Kacheln, Zuordnungen und Bearbeitungen (mit Rückfrage).
**„Nur bearbeitete“** blendet alle Kacheln ohne Bearbeitung aus; gezählt und gespeichert wird
trotzdem der ganze Bestand.

Darunter das **Kachelraster** der Fotos (bzw. im Webcam-Modus das Live-Bild).

Mehr dazu in [Kapitel 6 · Fotos importieren](06-fotos-importieren.md) und
[Kapitel 7 · Fotos zuordnen](07-zuordnen.md).

## Bereichsgröße anpassen

Die **Trennlinie** zwischen linkem und rechtem Bereich lässt sich mit der Maus verschieben, um mehr
Platz für die Liste oder die Fotos zu schaffen.

## Farben verstehen

Die Oberfläche nutzt Farben mit fester Bedeutung:

- **Grün** — zugeordnet, gespeichert oder aktuell ausgewählt.
- **Orange** — Foto wurde im Editor bearbeitet.
- **Rot (Minus statt Haken)** — Foto ist zum **Entkoppeln** (Löschen) markiert.
- **Gelb (pulsierend)** — hebt die Verknüpfung zwischen Foto und Listenzeile hervor.

Die vollständige Legende steht auf der [Übersichtsseite](../index.md#symbole-und-farben).
