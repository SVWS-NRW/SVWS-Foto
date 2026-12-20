# 3 · Anmeldung

[Zurück zur Übersicht](../index.md)

Beim Start erscheint der Anmeldebildschirm. Melden Sie sich mit **denselben Zugangsdaten wie im
SVWS-Client** an.

![Anmeldebildschirm mit Serveradresse, Datenbankschema, Benutzername und Kennwort; darunter die Links Hilfe, Impressum und Datenschutzhinweise](../assets/03-anmeldung.png)

## Eingabefelder

| Feld                                      | Beschreibung                                                                                                                                                                                 | Beispiel                              |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| **Serveradresse**                         | Adresse des SVWS-Servers. `https://` ist bereits vorgegeben; als Teil der SVWS-Tools ist die Adresse ggf. schon eingetragen ([Kapitel 2](02-installation-start.md#als-teil-der-svws-tools)). | `https://svws.beispielschule.example` |
| **Datenbankschema**                       | Das Schema (Mandant) Ihrer Schule. Meist aus einer Liste wählbar, siehe [unten](#datenbankschema-wählen).                                                                                    | `gymabc`                              |
| **Benutzername**                          | Ihr SVWS-Benutzername.                                                                                                                                                                       |                                       |
| **Kennwort**                              | Ihr SVWS-Kennwort.                                                                                                                                                                           |                                       |
| **Zertifikat vertrauen (selbstsigniert)** | Nur in der Desktop-App. Nur ankreuzen, wenn der Server ein selbstsigniertes bzw. nicht öffentlich vertrautes Zertifikat verwendet (z. B. ein Schulserver im eigenen Netz).                   |                                       |

Zum Anmelden auf **„Anmelden“** klicken.

In der **Web-App** fehlt das Häkchen „Zertifikat vertrauen“: Dort entscheidet der Browser über das
Zertifikat (siehe [Fehlerbehebung](14-fehlerbehebung.md#zertifikat-im-browser-akzeptieren)).

Beginnt die Serveradresse mit `http://`, erscheint unter dem Feld der Hinweis **„Unverschlüsselte
Verbindung“**. Das Kennwort wird dann bei jeder Anfrage lesbar übertragen. Verwenden Sie wenn
möglich `https://`.

## Datenbankschema wählen

Sobald eine Serveradresse eingetragen ist und der Server antwortet, fragt SVWS Foto ihn nach seinen
Datenbanken (ohne Anmeldung, kurz nach der letzten Eingabe). Dann wird aus dem Feld eine
**Auswahlliste** mit Pfeil-Symbol:

- Die Liste zeigt die **aktiven** Schemata des Servers; deaktivierte fehlen.
- Ist Ihr zuletzt verwendetes Schema dabei, ist es vorgewählt.
- **„Andere (manuell eingeben) …“** am Ende der Liste blendet das Textfeld ein, falls Ihr Schema
  nicht aufgeführt ist. Steht ein vorbelegtes Schema nicht in der Liste, ist diese Auswahl schon
  gesetzt und das Textfeld zeigt den Wert.
- Ist der Server nicht erreichbar oder liefert er keine Liste, bleibt es beim **Textfeld**. Eine
  Fehlermeldung erscheint dafür nicht.

Ändern Sie die Serveradresse, wird die Liste neu geladen.

## Was beim Anmelden passiert

Nach dem Klick prüft das Programm die Zugangsdaten und Ihre Berechtigung und lädt anschließend die
**Personenliste** des aktuellen Schuljahresabschnitts. **Erst wenn alles geladen ist**, wechselt
die Ansicht in den Arbeitsbereich. Schlägt etwas fehl, bleiben Sie mit einer **Fehlermeldung** auf
der Anmeldeseite (siehe [Kapitel 14 · Fehlerbehebung](14-fehlerbehebung.md)).

Geladen werden dabei nur die **Namen und Filterlisten** — nicht die Fotos und nicht der Fotostatus.
Beides käme sonst für die ganze Schule zusammen und machte die Anmeldung unnötig lang. Die
Schülerliste startet deshalb leer und füllt sich, sobald Sie
[eingegrenzt](05-schuelerliste-filter.md) haben.

## Zugangsdaten merken

Serveradresse, Datenbankschema und Benutzername werden nach erfolgreicher Anmeldung **gespeichert**
und beim nächsten Start wieder vorausgefüllt. Haben die SVWS-Tools eine Serveradresse oder ein
Standard-Schema vorgegeben, gilt diese Vorgabe vor dem Gespeicherten
([Kapitel 2](02-installation-start.md#als-teil-der-svws-tools)). Das **Kennwort** kann nur die Desktop-App speichern,
und nur, wenn Sie das in den [Einstellungen](12-einstellungen.md#kennwort-merken) einschalten.

Ein gemerktes Kennwort gehört zu genau dieser Verbindung. Ändern Sie Serveradresse,
Datenbankschema oder Benutzernamen, wird es aus dem Feld genommen, und Sie geben das Kennwort neu
ein.

## Benötigte Berechtigung

Zum Anmelden brauchen Sie **mindestens eines** dieser beiden SVWS-Rechte:

| Personenkreis | SVWS-Kompetenz                                                              |
| ------------- | --------------------------------------------------------------------------- |
| Schüler       | **„Schüler Individualdaten / Ändern“** (`SCHUELER_INDIVIDUALDATEN_AENDERN`) |
| Lehrkräfte    | **„Lehrerdaten / Ändern“** (`LEHRERDATEN_AENDERN`)                          |

Ohne diese Rechte lässt der Server kein Foto schreiben; die Anmeldung wird deshalb mit einem
entsprechenden Hinweis abgelehnt, statt Sie in ein Programm zu lassen, in dem nichts gespeichert
werden kann. Wenden Sie sich in diesem Fall an die SVWS-Administration Ihrer Schule.

Haben Sie nur **eines** der beiden Rechte, kommen Sie herein und arbeiten in diesem Personenkreis
vollwertig; der andere bleibt im Umschalter oben rechts grau (siehe [Kapitel 15](15-lehrermodus.md)).
Das Programm startet dann gleich im passenden Personenkreis.

Administratoren haben das Recht immer.

## Hilfe, Impressum und Datenschutzhinweise

Unter dem Anmeldeformular stehen drei Links:

- **Hilfe** öffnet dieses Handbuch im Browser (<https://svws-nrw.github.io/SVWS-Foto/>).
- **Impressum** zeigt das Impressum Ihrer Schule (wie es hinterlegt wird, steht in
  [Kapitel 2](02-installation-start.md#impressum-hinterlegen)).
- **Datenschutzhinweise** erklärt, welche Daten SVWS Foto verarbeitet.

## Abmelden

Über die Schaltfläche **Abmelden** (ganz rechts in der Kopfzeile) kehren Sie zum
Anmeldebildschirm zurück.

> [!WARNING]
> **Falsches Kennwort oder Server nicht erreichbar:** Prüfen Sie zuerst Serveradresse, Schema und
> Kennwort. Bei „Server nicht erreichbar“ liegt es oft am Zertifikat oder daran, dass die Web-App
> von einer anderen Adresse geladen wurde als der Server — mehr dazu in der
> [Fehlerbehebung](14-fehlerbehebung.md).
