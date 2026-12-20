# 14 · Fehlerbehebung

[Zurück zur Übersicht](../index.md)

Häufige Fragen und Lösungen. Findet sich Ihr Problem hier nicht, notieren Sie die genaue
Fehlermeldung und die **Version** (über
[„Über diese Software“](12-einstellungen.md#über-diese-software)).

![Anmeldebildschirm mit der Meldung „Benutzername oder Kennwort ist falsch“](../assets/14-fehlerbehebung.png)

## Anmeldung schlägt fehl

### „Anmeldung fehlgeschlagen: Benutzername oder Kennwort ist falsch.“

Zugangsdaten prüfen (dieselben wie im SVWS-Client). Groß- und Kleinschreibung beachten.

### „Diesem Benutzer fehlt jedes Recht zum Ändern von Fotos …“

Ohne eines der Rechte „Schüler Individualdaten / Ändern“ oder „Lehrerdaten / Ändern“ lässt der
Server kein Foto schreiben; die Anmeldung wird deshalb abgelehnt. Wenden Sie sich an die
SVWS-Administration Ihrer Schule (siehe [Kapitel 3](03-anmeldung.md#benötigte-berechtigung)).

### „Der SVWS-Server ist nicht erreichbar.“

Mögliche Ursachen:

- **Serveradresse** falsch (Tippfehler, `http://` statt `https://`, fehlender Port).
- **Netzwerk oder VPN:** Ist der Server aus Ihrem Netz erreichbar? Öffnen Sie die Serveradresse
  testweise im Browser.
- **Zertifikat:** Der Server verwendet ein selbstsigniertes Zertifikat (häufig bei Schulservern im
  eigenen Netz).
  - **Desktop-App:** Auf dem Anmeldebildschirm **„Zertifikat vertrauen (selbstsigniert)“**
    ankreuzen und erneut anmelden.
  - **Web-App:** Das Zertifikat im Browser akzeptieren, siehe
    [unten](#zertifikat-im-browser-akzeptieren).
- **Web-App von einer anderen Adresse geladen:** siehe
  [unten](#web-app-und-svws-server-unter-verschiedenen-adressen).

### Zertifikat im Browser akzeptieren

Die Web-App kann ein Zertifikat nicht selbst freigeben; das entscheidet der Browser.

1. Die **Serveradresse** des SVWS-Servers in einem neuen Tab öffnen, z. B.
   `https://svws.beispielschule.example`.
2. Der Browser warnt vor dem Zertifikat. Über **„Erweitert“** bzw. **„Weitere Informationen“** die
   Seite trotzdem aufrufen (die Bezeichnung unterscheidet sich je nach Browser).
3. Zurück zur Web-App wechseln und erneut anmelden.

Die Freigabe gilt im Browser für diesen Server, bis Sie die Browserdaten löschen. Dauerhaft besser
ist ein Zertifikat, dem die Rechner der Schule vertrauen — sprechen Sie dazu Ihre IT-Betreuung an.

### Web-App und SVWS-Server unter verschiedenen Adressen

Ein Browser lässt eine Webseite nur mit Servern unter **derselben Adresse** (Protokoll, Rechnername
und Port) sprechen, es sei denn, der Server erlaubt es ausdrücklich. Der SVWS-Server erlaubt das
nicht in einer Form, die der Browser bei einer Anmeldung akzeptiert. Wird die Web-App von einer
anderen Adresse geladen als der SVWS-Server, scheitert deshalb jede Anfrage, und SVWS Foto meldet
„nicht erreichbar“.

Lösungen:

- die Web-App **vom SVWS-Server bzw. unter dessen Adresse** ausliefern (siehe
  [Kapitel 2](02-installation-start.md#web-app-aus-dem-zip)), oder
- die **Desktop-App** verwenden — sie unterliegt dieser Beschränkung nicht.

### „Der SVWS-Server hat unerwartet geantwortet …“

Unter der Serveradresse antwortet etwas anderes als ein SVWS-Server, oder der Server ist älter als
Version 1.5.1. Serveradresse und Version prüfen.

## Nach der Anmeldung ist die Schülerliste leer

Das ist Absicht: Die Liste zeigt erst Zeilen, wenn Sie über Jahrgang, Klasse, Kurs oder die
Namenssuche eingegrenzt haben — oder den Schalter **„Alle Schüler“** einschalten (siehe
[Kapitel 5](05-schuelerliste-filter.md)).

## Die Schaltfläche „Ordner…“ tut nichts

- Es sollte sich ein Ordnerdialog öffnen. Liegt er hinter dem Programmfenster? Prüfen Sie die
  Taskleiste.
- **Browser:** Hat der Browser gefragt, ob die Seite die Dateien sehen darf, und wurde das
  abgelehnt? Dann erneut auf „Ordner…“ klicken und zustimmen.
- Erscheint eine rote Fehlermeldung im Foto-Bereich, gibt sie den Grund an.

## Beim Verkleinern erscheint kein Zielordner, sondern ein Download

Das ist in Firefox so vorgesehen: Ohne Ordnerzugriff des Browsers entsteht eine ZIP-Datei (siehe
[Kapitel 11](11-verkleinern.md#zielordner-oder-zip-datei)). Wer direkt in einen Ordner schreiben
möchte, nutzt Chrome, Edge oder die Desktop-App.

## Fotos ruckeln beim Scrollen

Sehr große Originalfotos verlangsamen die Anzeige. Nutzen Sie die
[Stapel-Verkleinerung](11-verkleinern.md), um den Ordner vorab zu verkleinern.

## Ziehen und Ablegen funktioniert nicht

Ordnen Sie alternativ per **Doppelklick** oder **Rechtsklick-Menü** zu ([Kapitel 7](07-zuordnen.md)).
Hilft das nicht, das Programm bzw. den Browser-Tab neu laden.

## Beim Speichern werden Fotos übersprungen

Häufigste Ursache: **mehrere Fotos** zeigen auf **dieselbe** Person. Pro Person ist nur ein Foto
möglich. Die Rückmeldung nennt die Anzahl der übersprungenen Fotos; korrigieren Sie die betroffenen
Zuordnungen und speichern Sie erneut.

## Beim Speichern bricht die Übertragung ab

Lehnt der Server einen Block ab, nennt die Meldung, wie viele Fotos vorher bereits gespeichert
wurden, und den Grund. Die schon gespeicherten Fotos werden beim nächsten Versuch nicht noch einmal
übertragen (siehe [Kapitel 10](10-speichern.md#wenn-der-server-einen-block-ablehnt)).

## Ein zugeordnetes Foto ist falsch

Zuordnung aufheben (Doppelklick auf die Kachel oder Rechtsklick → „Zuweisung aufheben“) und das
richtige Foto zuordnen. Solange nicht gespeichert wurde, ist im SVWS-Server nichts verändert.

## Ich finde die Verknüpfung nicht wieder

Klicken Sie auf das zugeordnete Foto **oder** die zugeordnete Zeile: Beide pulsieren gelb, und der
jeweils andere Bereich scrollt bei Bedarf zum Partner
([Kapitel 7](07-zuordnen.md#verknüpfung-sichtbar-machen)).

## Falsches Schema oder Schema fehlt in der Liste

Nach Eingabe der Serveradresse bietet die Anmeldung die Datenbanken des Servers als **Auswahlliste**
an ([Kapitel 3](03-anmeldung.md#datenbankschema-wählen)). Deaktivierte Schemata sind nicht dabei.
Fehlt Ihr Schema, wählen Sie **„Andere (manuell eingeben) …“** und tippen es ein. Erscheint gar
keine Liste, ist der Server von der Anmeldung aus nicht erreichbar oder liefert keine Liste; das
Textfeld funktioniert dann wie gewohnt. Auf Groß- und Kleinschreibung achten.

## Zugangsdaten werden nicht gemerkt

Serveradresse, Schema und Benutzername werden nach erfolgreicher Anmeldung gespeichert. Das
**Kennwort** speichert nur die Desktop-App, und nur, wenn „Kennwort merken“ aktiv ist
([Einstellungen](12-einstellungen.md#kennwort-merken)). In der Web-App wird es nie gespeichert.
Ist das Häkchen ausgegraut („Auf diesem Computer ist kein sicherer Schlüsselspeicher verfügbar.“),
fehlt dem Rechner ein sicherer Speicher — unter Linux meist ein eingerichteter Schlüsselbund.

## Das Impressum zeigt den Beispieltext

Die Datei `impressum.js` fehlt oder enthält einen Fehler. Wo sie liegen muss und wie sie aufgebaut
ist, steht in [Kapitel 2](02-installation-start.md#impressum-hinterlegen).
