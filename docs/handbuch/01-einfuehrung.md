# 1 · Einführung und Überblick

[Zurück zur Übersicht](../index.md)

## Was ist SVWS Foto?

SVWS Foto ist ein Programm zur Verwaltung von **Schüler- und Lehrerfotos** (z. B. für
Schülerausweise). Es liest Fotos aus einem Ordner oder von einer Webcam ein, ordnet sie den
Personen zu und speichert sie über die Schnittstelle des **SVWS-Servers** in der Schuldatenbank.

![Arbeitsbereich mit gefilterter Klasse links und zugeordneten Fotos rechts; im Kopf das gespeicherte und das neue Foto der markierten Schülerin](../assets/01-einfuehrung.png)

## Was kann das Programm?

- **Fotos importieren** aus einem Ordner (JPG/JPEG, PNG) oder per **Webcam**.
- **Automatisch zuordnen** über den Dateinamen (= interne Schüler-ID), eine `Bildimport.txt` oder
  eine `meta.xml` (von Fotografen-CDs).
- **Manuell zuordnen** per Doppelklick, Rechtsklick-Menü oder Ziehen und Ablegen.
- Fotos **zuschneiden, drehen und korrigieren** (Bildeditor: Ausschnitt, 90°-Drehung,
  Gerade-Rücken, Helligkeit, Kontrast, Sättigung, Farbtemperatur), ohne die Originale zu verändern.
- Den Ausschnitt **automatisch um das Gesicht legen** und quer liegende Fotos **aufrichten** — für
  ein Foto oder für alle auf einmal. Die Gesichtserkennung läuft dabei vollständig auf dem eigenen
  Rechner.
- Fotos **gebündelt speichern** (in die SVWS-Datenbank übertragen).
- Zwischen **Schülern und Lehrkräften** umschalten — oben rechts in der Kopfzeile
  ([Kapitel 15](15-lehrermodus.md)).
- Ganze Fotoordner vorab **verkleinern** (Stapelverarbeitung).
- Den **Einwilligungsstatus** „Foto“ je Person anzeigen.

## Desktop-App und Web-App

SVWS Foto gibt es als **Desktop-App** für Windows und Linux und als **Web-App**, die im Browser
läuft. Beide bieten denselben Funktionsumfang; die wenigen Unterschiede stehen in
[Kapitel 2](02-installation-start.md#desktop-app-und-web-app-im-vergleich).

## Wie ist das Programm aufgebaut?

Die Oberfläche ist **zweigeteilt**:

- **Links** die **Personenliste** mit Filtern und zwei Foto-Vorschauen (gespeichertes und neu
  zugeordnetes Foto).
- **Rechts** der **Foto-Bereich** mit den eingelesenen Bildern als Kacheln bzw. der Webcam.

Details dazu in [Kapitel 4 · Die Programmoberfläche](04-oberflaeche.md).

## Voraussetzungen

- Zugang zu einem **SVWS-Server** ab Version 1.5.1 (Serveradresse, Datenbankschema,
  Benutzername, Kennwort).
- Ein Benutzerkonto mit dem Recht, **Schüler-Individualdaten** oder **Lehrerdaten zu ändern** —
  ohne eines davon wird die Anmeldung abgelehnt (siehe [Kapitel 3 · Anmeldung](03-anmeldung.md)).

## Wichtige Grundbegriffe

| Begriff | Bedeutung |
|---|---|
| **Schuljahresabschnitt** | Zeitraum (Halbjahr), für den die Schülerliste geladen wird. |
| **Zuordnung** | Verbindung eines Fotos mit einer Person — zunächst nur *vorgemerkt*, bis gespeichert wird. |
| **Übertragen / Speichern** | Erst hierbei werden die zugeordneten Fotos wirklich in der Datenbank abgelegt. |
| **Nur-Lese-Modus** | Ansicht ohne Schreibrecht im gewählten Personenkreis: Fotos können angesehen, aber nicht gespeichert werden. |

> [!TIP]
> **Grundprinzip:** Zuordnen und Bearbeiten verändern zunächst **nichts** in der Datenbank. Erst
> **„In Datenbank übertragen“** speichert alle vorgemerkten Fotos.
