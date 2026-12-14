# 12 · Einstellungen

[Zurück zur Übersicht](../index.md)

Die Einstellungen öffnen Sie über das **Zahnrad-Symbol** in der Kopfzeile.

![Dialog „Einstellungen“ mit Standard-Zielgröße und Einwilligungsart für die Foto-Kennzeichnung](../assets/12-einstellungen.png)

## Zielgröße

Die **Standard-Zielgröße** ist die Kantenlänge der **längeren** Bildseite (in Pixel), auf die Fotos
beim Speichern und beim Verkleinern gebracht werden. Die kürzere Seite wird **proportional**
angepasst.

- Zulässiger Bereich: **160 bis 500 Pixel**.
- **Vorgabe: 500** (höchste Qualität im zulässigen Bereich).

> [!TIP]
> **Welche Größe?** Für Schülerausweise ist die Vorgabe meist gut geeignet. Kleinere Werte sparen
> Speicher, gehen aber auf Kosten der Schärfe.

## Einwilligungsart für die Foto-Kennzeichnung

Die **Einwilligungsarten** legt Ihre Schule im SVWS-Server selbst fest — an der einen Schule heißt
die passende Art „Verwendung Foto“, an der nächsten „Recht am Bild“. Deshalb wählen Sie hier aus,
welche Art die Spalte **„Einw.“** der Liste auswerten soll:

| Auswahl                         | Wirkung                                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Automatisch erkennen**        | Das Programm sucht im Katalog nach einer Art mit „Foto“, „Bild“, „Porträt“ o. ä. In Klammern steht, was es gefunden hat. Vorgabe. |
| **Keine — Spalte ausblenden**   | Es wird kein Einwilligungsstatus ausgewertet.                                                                                     |
| _(eine der Einwilligungsarten)_ | Genau diese Art wird ausgewertet.                                                                                                 |

Die Auswahlliste zeigt die Arten Ihrer Schule und ist nur nach erfolgter Anmeldung gefüllt. Die
Einstellung wird dauerhaft gespeichert.

> [!TIP]
> **Wenn die Spalte durchgehend das graue Minus-Symbol zeigt,** hat die automatische Erkennung nichts
> gefunden. Wählen Sie die richtige Einwilligungsart hier von Hand aus — siehe auch
> [Kapitel 13](13-einwilligungen-datenschutz.md).

## Kennwort merken

Diese Option gibt es **nur in der Desktop-App**. Sie erscheint als Häkchen **„Kennwort im sicheren
Speicher dieses Computers merken“**.

- **aus** (Vorgabe): Nur Serveradresse, Schema und Benutzername werden gemerkt; das Kennwort geben
  Sie bei jeder Anmeldung neu ein.
- **ein**: Das Kennwort wird im **geschützten Speicher des Betriebssystems** abgelegt (unter
  Windows verschlüsselt für Ihr Benutzerkonto, unter Linux im Schlüsselbund) und bei der nächsten
  Anmeldung vorausgefüllt, aber nur für dieselbe Serveradresse, dasselbe Schema und denselben
  Benutzer.

Je nach Umgebung sieht die Option unterschiedlich aus:

- **Desktop-App mit sicherem Speicher** (Windows, Linux mit Schlüsselbund): Das Häkchen ist
  bedienbar.
- **Desktop-App ohne sicheren Speicher** (z. B. Linux ohne Schlüsselbund): Das Häkchen ist
  **ausgegraut und nicht gesetzt**; darunter steht der Hinweis **„Auf diesem Computer ist kein
  sicherer Schlüsselspeicher verfügbar.“** Das Kennwort wird dann nie gespeichert, auch wenn es
  früher einmal gemerkt war.
- **Web-App**: Die Option fehlt ganz — ein Browser bietet keinen sicheren Speicher, dort wird das
  Kennwort nie gespeichert.

> [!WARNING]
> **Gemeinsam genutzte Rechner:** An gemeinsam genutzten Geräten sollte „Kennwort merken“
> **ausgeschaltet** bleiben.

## Speichern und Übernehmen

Änderungen werden mit **„Speichern“** übernommen. Die Zielgröße wirkt sich unmittelbar auf das
nächste Übertragen und Verkleinern aus.

## Über diese Software

Über das **Info-Symbol** in der Kopfzeile öffnet sich ein Fenster mit:

- **Programmname** und **Version**,
- dem Link zum **Quellcode** des Projekts,
- dem Link zum **Melden von Problemen**,
- Urheber und Lizenz (BSD-3-Clause).

![Fenster „Über diese Software“ mit Version, Quellcode-Link und Lizenz](../assets/12-ueber-diese-software.png)

Nennen Sie die Version bei Rückfragen oder Fehlermeldungen, damit die richtige Programmversion
zugeordnet werden kann.
