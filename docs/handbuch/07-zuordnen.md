# 7 · Fotos zuordnen

[Zurück zur Übersicht](../index.md)

„Zuordnen“ verbindet ein Foto mit einer Person. Die Zuordnung ist zunächst nur **vorgemerkt** —
erst beim [Übertragen in die Datenbank](10-speichern.md) wird sie gespeichert.

![Nach dem Einlesen mit Bildimport.txt: zwölf Fotos zugeordnet, zwei Kacheln noch offen](../assets/07-zuordnen.png)

> [!NOTE]
> **Ein Foto pro Person:** Jeder Person kann **nur ein** Foto zugeordnet sein. Ordnen Sie ihr ein
> neues Foto zu, wird die bisherige Zuordnung automatisch gelöst.

## Manuelle Zuordnung

Es gibt drei gleichwertige Wege.

### 1. Doppelklick

1. In der **Schülerliste** die Zeile anklicken (markieren).
2. Im Foto-Bereich das gewünschte Foto **doppelklicken**.

Das Foto wird der markierten Person zugeordnet.

### 2. Ziehen und Ablegen

Ein Foto mit gedrückter Maustaste auf die **Zeile** ziehen und dort loslassen. Beim Ziehen hebt
sich die Zielzeile **grün** hervor.

### 3. Rechtsklick-Menü

1. Zeile **und** Foto markieren.
2. Rechtsklick auf das Foto **oder** auf die Zeile → **„Aktuelles Foto zuweisen“**.

![Rechtsklick-Menü einer offenen Kachel mit dem Eintrag „Aktuelles Foto zuweisen“](../assets/07-zuordnen-kontextmenue.png)

Nach dem Zuordnen wird die Markierung wieder aufgehoben. Die erfolgreiche Zuordnung erkennen Sie am
**Foto-Symbol mit grünem Haken** in der Spalte „Zuord.“ und am **grünen Häkchen** an der Kachel.

## Zuordnung aufheben

- **Doppelklick** auf eine bereits zugeordnete Kachel, **oder**
- Rechtsklick auf die zugeordnete Kachel bzw. Zeile → **„Zuweisung aufheben“**.

Zum Zurücksetzen **aller** Zuordnungen dient die Schaltfläche **„Alle aufheben“** in der
Werkzeugleiste (mit Sicherheitsabfrage). Bereits **gespeicherte** Fotos bleiben davon unberührt.

## Verknüpfung sichtbar machen

Um zu sehen, welches Foto zu welcher Person gehört, klicken Sie **einfach** auf ein zugeordnetes
Foto oder eine zugeordnete Zeile: Kachel und Zeile **pulsieren gelb**. Ist der jeweilige
Partner gerade nicht sichtbar, **scrollt** der andere Bereich automatisch dorthin.

## Automatische Zuordnung

Wählen Sie beim Einlesen einen der automatischen Modi
([Kapitel 6](06-fotos-importieren.md#modus-wählen)). Nach dem Einlesen sind passende Fotos bereits
zugeordnet (grüner Punkt, Name statt Dateiname); nicht zuordenbare bleiben rot und können manuell
zugeordnet werden.

| Modus | Abgleich über | Hinweise |
|---|---|---|
| **Dateiname = Schüler-ID** | Dateiname ohne Endung (z. B. `1234.jpg` → ID 1234) | Schnellster Weg, wenn der Fotograf nach ID benennt. |
| **Bildimport.txt** | ID-Spalte der Liste | Name, Klasse und Geburtsdatum dienen der Plausibilitätsprüfung. |
| **meta.xml** | Nachname, Vorname und Geburtsdatum | Weicht eines davon ab, schlägt die Zuordnung fehl. |

**Mehrdeutigkeiten** (z. B. zwei passende Personen) führen bewusst zu **keiner** automatischen
Zuordnung — die Kachel bleibt rot und muss manuell zugewiesen werden.

Die automatische Zuordnung **folgt der Filterung** links: Zugeordnet wird nur, wer gerade in der
Liste steht. Gehören Fotos zu Personen außerhalb der Filterung, nennt ein Hinweis deren Anzahl. Mit
dem Schalter [„Liste aus Fotos“](05-schuelerliste-filter.md#liste-aus-fotos) zeigt die Liste genau
diese Personen.

### Format der `Bildimport.txt`

Textdatei im Fotoordner, je Zeile ein Schüler, Felder durch Semikolon getrennt:

```text
ID;Nachname;Vorname;Geburtsdatum;Klasse;Dateiname
123;Mustermann;Max;12.03.2012;5a;IMAGE001.JPG
125;Musterfrau;Erika;24.06.2012;5b;IMAGE002.JPG
```

Eine optionale Kopfzeile sowie fehlerhafte Einzelzeilen werden toleriert; die Anzahl
übersprungener Zeilen wird gemeldet.
