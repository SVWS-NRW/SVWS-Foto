# 2 · Installation und Programmstart

[Zurück zur Übersicht](../index.md)

SVWS Foto gibt es in drei Paketen. Alle drei enthalten dieselbe Anwendung; sie stehen auf der
Release-Seite des Projekts zum Herunterladen bereit.

| Paket | Für |
|---|---|
| `SVWS-Foto-Setup-<version>.exe` | Desktop-App für Windows (Installer) |
| `SVWS-Foto-<version>.AppImage` | Desktop-App für Linux |
| `svws-foto-<version>-webserver.zip` | Web-App zum Ausliefern über einen Webserver |

## Windows: Installer

1. `SVWS-Foto-Setup-<version>.exe` herunterladen und starten.
2. Der Installer läuft ohne weitere Fragen durch und legt eine Verknüpfung auf dem Desktop sowie
   einen Eintrag im Startmenü unter **SVWS** an.
3. SVWS Foto über die Verknüpfung starten.

Zeigt Windows beim ersten Start einen Hinweis des SmartScreen-Filters, lässt sich das Programm über
**„Weitere Informationen“ → „Trotzdem ausführen“** starten.

Eine neue Version wird genauso installiert; sie ersetzt die vorhandene. Einstellungen bleiben
erhalten.

## Linux: AppImage

1. `SVWS-Foto-<version>.AppImage` herunterladen.
2. Die Datei ausführbar machen, z. B. im Terminal:

   ```bash
   chmod +x SVWS-Foto-<version>.AppImage
   ```

3. Per Doppelklick oder im Terminal starten.

Startet das AppImage nicht, fehlt meist die FUSE-Bibliothek (unter Ubuntu und Debian das Paket
`libfuse2`).

## Web-App aus dem ZIP

Die Web-App ist eine Sammlung statischer Dateien. Sie braucht keinen eigenen Server-Dienst, nur
einen Webserver, der die Dateien ausliefert.

1. `svws-foto-<version>-webserver.zip` entpacken.
2. Den Inhalt in ein Verzeichnis des Webservers kopieren, z. B. in einen Unterordner `tools/foto/`.
3. Die Adresse im Browser öffnen, z. B. `https://svws.beispielschule.example/tools/foto/`.

> [!IMPORTANT]
> **Gleicher Ursprung:** Der Browser lässt die Web-App nur mit einem SVWS-Server sprechen, der
> unter **derselben Adresse** (Protokoll, Rechnername und Port) erreichbar ist, von der die Web-App
> geladen wurde. Liefern Sie die Web-App deshalb vom SVWS-Server bzw. von dessen Rechnername aus.
> Für einen SVWS-Server unter einer anderen Adresse verwenden Sie die Desktop-App
> (siehe [Fehlerbehebung](14-fehlerbehebung.md#der-svws-server-ist-nicht-erreichbar)).

Beim ersten Start ist die Adresse, unter der Sie die Web-App aufgerufen haben (`http` oder
`https`), als Serveradresse vorausgefüllt.

## Als Teil der SVWS-Tools

Kommt SVWS Foto mit den SVWS-Tools auf den SVWS-Server oder auf einen Arbeitsplatz, liegt es dort
im Ordner `foto/` und läuft unter `…/app/foto/`. Hat die IT die Serveradresse und ein
Standard-Schema für die SVWS-Tools hinterlegt (Datei `start/svws-tools-config.js`), übernimmt
SVWS Foto beides für die Anmeldung. Diese Vorgabe gilt **vor** schon gespeicherten Angaben von
Serveradresse und Schema; ein gemerktes Kennwort gehört zur gespeicherten Adresse und wird dann
nicht übernommen. Benutzername und Kennwort werden nie vorbelegt.

## Impressum hinterlegen

Unter der Anmeldung stehen die Links **Hilfe**, **Impressum** und **Datenschutzhinweise**. Das
Impressum ist das Ihrer Schule; Sie hinterlegen es einmalig als Datei `impressum.js`.

1. Die mitgelieferte Vorlage `impressum.example.js` kopieren und die Kopie `impressum.js` nennen.
   (In der Web-App liegt die Vorlage im entpackten Ordner; für die Desktop-App können Sie die
   Datei aus dem Web-App-ZIP nehmen.)
2. Die Datei mit einem Texteditor öffnen und den Text zwischen den beiden Backticks (`` ` ``)
   durch die Angaben Ihrer Schule ersetzen. Markdown ist erlaubt (`**fett**`, `## Überschrift`).
   Eine Leerzeile beginnt einen neuen Absatz; für einen Zeilenumbruch innerhalb eines Absatzes
   (etwa in der Anschrift) setzen Sie zwei Leerzeichen ans Zeilenende, wie es die Vorlage zeigt.
3. Die Datei ablegen:

   | Variante | Ablageort |
   |---|---|
   | Web-App | im selben Verzeichnis wie `index.html` |
   | Windows | im Programmordner neben `SVWS Foto.exe` (Rechtsklick auf die Verknüpfung → „Dateispeicherort öffnen“) |
   | Linux | im selben Verzeichnis wie die AppImage-Datei |

Fehlt die Datei oder ist sie fehlerhaft, zeigt SVWS Foto das Beispiel-Impressum mit einem Hinweis.
Die Datenschutzhinweise sind fest in die Anwendung eingebaut.

## Desktop-App und Web-App im Vergleich

| Funktion | Desktop-App | Web-App in Chrome / Edge | Web-App in Firefox |
|---|---|---|---|
| Anmelden, Fotos speichern | ja | ja, bei gleichem Ursprung | ja, bei gleichem Ursprung |
| SVWS-Server unter anderer Adresse | ja | nein | nein |
| Fotos aus einem Ordner laden | ja | ja | ja (Ordnerauswahl des Browsers) |
| Webcam-Aufnahme | ja | ja | ja |
| Verkleinern in einen Zielordner | ja | ja | als ZIP-Download ([Kapitel 11](11-verkleinern.md)) |
| Foto „speichern unter…“ | Speichern-Dialog | Speichern-Dialog | Download |
| Selbstsignierte Zertifikate | Häkchen „Zertifikat vertrauen“ | im Browser akzeptieren | im Browser akzeptieren |
| Kennwort merken | ja ([Kapitel 12](12-einstellungen.md#kennwort-merken)) | nein | nein |

## Programmstart

Nach dem Start erscheint der **Anmeldebildschirm** (siehe [Kapitel 3](03-anmeldung.md)). Das
Fenster lässt sich frei in der Größe ändern und maximieren.

Die installierte **Version** finden Sie jederzeit über die Schaltfläche **„Über diese Software“**
(Info-Symbol) rechts in der Kopfzeile — siehe
[Kapitel 12](12-einstellungen.md#über-diese-software).

## Erste Schritte nach dem Start

1. **Anmelden** — [Kapitel 3](03-anmeldung.md).
2. Kommt beim Anmelden der Hinweis auf eine fehlende Kompetenz, fehlt dem Konto das Schreibrecht —
   [Kapitel 3](03-anmeldung.md#benötigte-berechtigung).
3. Die Schülerliste **eingrenzen** — [Kapitel 5](05-schuelerliste-filter.md).
