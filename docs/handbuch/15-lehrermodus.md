# 15 · Fotos von Lehrkräften

[Zurück zur Übersicht](../index.md)

SVWS Foto verwaltet nicht nur Schülerfotos, sondern auch die Fotos von **Lehrkräften und
Personal**. Sie schalten dazu **oben rechts in der Kopfzeile** zwischen **Schüler** und
**Lehrkräfte** um. Der Umschalter sitzt links neben den Werkzeug-Schaltflächen der Kopfzeile.

![Lehrermodus: Liste des Kollegiums mit Kürzel, Fotostatus und Einwilligung; im Kopf das Foto einer Lehrkraft](../assets/15-lehrermodus.png)

Alles, was Sie aus den vorherigen Kapiteln kennen, gilt auch hier: Fotos aus einem Ordner einlesen,
zuordnen, im Bildeditor zuschneiden, per Webcam aufnehmen, gespeicherte Fotos nachbearbeiten oder
löschen. Die Bedienung ist dieselbe — nur die Liste links sieht anders aus.

## Die Liste im Lehrermodus

| | Schülermodus | Lehrermodus |
|---|---|---|
| **Erste Spalte** | Nachname | **Kürzel** |
| **Weitere Spalten** | Vorname, Klasse | Nachname, Vorname |
| **Erst eingrenzen?** | ja — die Liste startet leer | **nein** — die Liste zeigt sofort alle |

> [!TIP]
> **Warum die Liste hier sofort erscheint:** Im Schülermodus muss das Programm den Fotostatus jeder
> sichtbaren Zeile beim Server erfragen; deshalb bleibt die Liste dort bis zur ersten Eingrenzung
> leer. Beim Kollegium kommt der Fotostatus **mit dem Bestand in einem Zug** — eine Sperre wäre hier
> ohne Grund lästig.

## Die Filter im Lehrermodus

| Filter | Beschreibung |
|---|---|
| **Suche** | Sucht in **Nachname, Vorname und Kürzel**. Rechts daneben der graue Knopf zum Zurücksetzen aller Filter. |
| **Liste aus Fotos** | Wie im Schülermodus ([Kapitel 5](05-schuelerliste-filter.md#liste-aus-fotos)). |
| **Sichtbarkeit** | **Aktive** (Vorgabe) · **Sichtbare** · **Alle**. SVWS führt beides getrennt: „aktiv“ heißt, die Person gehört zum Kollegium; „sichtbar“ heißt, sie soll in den Programmen erscheinen. |
| **Personaltyp** | Zum Beispiel `LEHRER` oder `SEKRETARIAT` — die Liste zeigt genau die Typen, die Ihre Schule pflegt. |
| **Foto** | **alle** · **Mit Foto** · **Ohne Foto**. Praktisch, um schnell zu sehen, wem noch ein Bild fehlt. |

Alle Filter wirken gleichzeitig (UND). Unten steht die Anzahl der Treffer, hier als
**„n Lehrkräfte“**.

## Berechtigungen

Für Lehrerfotos verlangt der SVWS-Server ein **anderes Recht** als für Schülerfotos:

| Personenkreis | Benötigte SVWS-Kompetenz |
|---|---|
| Schüler | **Schüler Individualdaten / Ändern** (`SCHUELER_INDIVIDUALDATEN_AENDERN`) |
| Lehrkräfte | **Lehrerdaten / Ändern** (`LEHRERDATEN_AENDERN`) |

- Für die **Anmeldung** genügt **eines** der beiden Rechte.
- Fehlt Ihnen eines, bleibt der zugehörige Eintrag im Umschalter **grau**. Fahren Sie mit der Maus
  darüber — der Hinweis nennt die fehlende Kompetenz, die Ihre SVWS-Administration vergeben kann.

## Speichern: ein wichtiger Unterschied

Schülerfotos überträgt das Programm **gebündelt** — 25 Bilder je Vorgang, entweder alle oder
keines. Für Lehrkräfte bietet der SVWS-Server das **nicht** an; dort wird **jedes Foto einzeln**
gespeichert.

> [!WARNING]
> **Teilweise gespeichert ist möglich:** Bricht die Übertragung im Lehrermodus mit einem Fehler ab,
> sind die **bis dahin übertragenen Fotos bereits gespeichert**. Prüfen Sie in diesem Fall die
> Foto-Spalte der Liste und übertragen Sie den Rest erneut — bereits gespeicherte Fotos werden dabei
> einfach überschrieben.

## Einwilligungen

Auch Lehrkräfte können Einwilligungen zur Verwendung ihres Fotos haben; die Spalte „Einw.“
funktioniert wie im Schülermodus ([Kapitel 13](13-einwilligungen-datenschutz.md)).

SVWS führt die Einwilligungsarten **getrennt nach Personenkreis**. Das Programm wertet deshalb im
Lehrermodus nur Arten aus, die für Lehrkräfte gelten (oder für keinen Kreis ausdrücklich festgelegt
sind). Ist unter [Einstellungen](12-einstellungen.md) eine Einwilligungsart gewählt, die zum
**anderen** Personenkreis gehört, schlägt das Programm hier automatisch die passende vor.

## Beim Umschalten

Ein Wechsel des Personenkreises **verwirft den Arbeitsstand**: geöffneter Ordner, eingelesene
Kacheln und alle noch nicht übertragenen Zuordnungen. Das muss so sein — eine Zuordnung zeigt auf
eine Person **dieser** Liste, und in der anderen Liste gehört dieselbe interne Nummer zu jemand
anderem.

Sind noch Zuordnungen offen, fragt das Programm vorher nach:

![Rückfrage „Personenkreis wechseln?“ mit den Schaltflächen „Abbrechen“ und „Wechseln und verwerfen“](../assets/15-umschalten.png)

**„Abbrechen“** lässt alles, wie es ist; **„Wechseln und verwerfen“** wechselt und verwirft die
Zuordnungen. Bereits **übertragene** Fotos sind davon nicht betroffen — die stehen in der
SVWS-Datenbank.
