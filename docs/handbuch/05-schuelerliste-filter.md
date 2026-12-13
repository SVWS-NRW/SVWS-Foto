# 5 · Schülerliste und Filter

[Zurück zur Übersicht](../index.md)

Die **Schülerliste** links zeigt die Schülerinnen und Schüler des aktuellen
Schuljahresabschnitts. Die Filterung erfolgt sofort, während Sie tippen bzw. auswählen.

Dieses Kapitel beschreibt den **Schülermodus**. Steht der Umschalter oben rechts auf
**Lehrkräfte**, sieht die Liste anders aus — dazu [Kapitel 15](15-lehrermodus.md).

![Schülerliste mit geöffnetem Statusfilter (aktiv, beurlaubt, ehemalig) und eingeschaltetem Schalter „Alle Schüler“](../assets/05-schuelerliste-filter.png)

> [!IMPORTANT]
> **Erst eingrenzen, dann sehen:** Die Liste startet **leer**. Sie zeigt erst Zeilen, sobald Sie
> über **Jahrgang, Klasse, Kurs** oder die **Namenssuche** eingegrenzt haben. Das ist Absicht:
> Eine ganze Schule auf einmal ist weder übersichtlich, noch lässt sich für sie der Fotostatus in
> vertretbarer Zeit ermitteln (siehe [Hinweis zur Leistung](#hinweis-zur-leistung)). Der
> Status-Filter allein (Vorgabe „Aktiv“) zählt dabei **nicht** als Eingrenzung.
>
> Wenn Sie die ganze Schule wirklich brauchen, gibt es dafür den Schalter **„Alle Schüler“**. Er
> hebt nur die Sperre auf — die übrigen Filter wirken weiter, und der Fotostatus wird dann im
> Hintergrund für alle Zeilen nachgeladen, was einen Moment dauert.

## Die Filter

Die Filter stehen untereinander im linken Kopfbereich:

| Filter | Beschreibung |
|---|---|
| **Namenssuche** | Sucht in Vor- und Nachname. Rechts daneben ein grauer Knopf zum **Zurücksetzen aller Filter**. |
| **Liste aus Fotos** | Schalter: baut die Liste aus den eingelesenen Fotos auf (siehe [unten](#liste-aus-fotos)). |
| **Alle Schüler** | Schalter: zeigt die Liste auch **ohne** Eingrenzung. Die übrigen Filter wirken weiter. |
| **Status** | Mehrfachauswahl (z. B. aktiv, beurlaubt, ehemalig). **Vorgabe: nur „aktiv“**. |
| **Jahrgang** | Ein Jahrgang. |
| **Klasse** | Eine Klasse. |
| **Kurs** | Ein Kurs — zeigt die Schüler dieses Kurses. |

Alle Filter wirken **gleichzeitig** (UND-Verknüpfung). Ganz unten sehen Sie die **Anzahl der
Treffer**.

> [!TIP]
> **Filter bauen aufeinander auf:** Wählen Sie einen **Jahrgang**, zeigt die **Klassen**-Liste nur
> noch dessen Klassen und die **Kurs**-Liste nur noch dessen Kurse. Wählen Sie zusätzlich eine
> **Klasse**, bleiben in der **Kurs**-Liste nur noch die Kurse dieser Klasse übrig. Passt eine
> bereits getroffene Auswahl nicht mehr (z. B. eine Klasse aus einem anderen Jahrgang), wird sie
> automatisch entfernt.

Beim Laden ist der Status-Filter automatisch auf **„aktiv“** gesetzt, damit ehemalige Schüler
nicht stören. Über die Mehrfachauswahl können Sie weitere Status hinzunehmen oder den Filter
leeren (= alle).

## Zurücksetzen

Der graue Knopf **neben der Namenssuche** setzt **alle** Filter zurück — der Status springt dabei
wieder auf die Vorgabe „aktiv“.

## Liste aus Fotos

Haben Sie einen Fotoordner mit automatischer Zuordnung eingelesen
([Kapitel 7](07-zuordnen.md#automatische-zuordnung)), ordnet das Programm nur Fotos von Personen
zu, die die Liste gerade zeigt. Gehören Fotos zu Personen außerhalb der Filterung, weist ein
Hinweis darauf hin.

Der Schalter **„Liste aus Fotos“** dreht das um: Die Liste zeigt dann genau die Personen, zu denen
im Fotoordner ein Foto gefunden wurde. Die übrigen Filter sind solange gesperrt. Ein erneuter Klick
schaltet zurück.

## Die Tabellenspalten

| Spalte | Bedeutung |
|---|---|
| **Nachname / Vorname / Klasse** | Stammdaten; nach diesen Spalten lässt sich **sortieren** (Klick auf die Überschrift). |
| **Zuord.** | Foto-Symbol mit **grünem Haken**: Diesem Schüler wurde **in dieser Sitzung** ein Foto zugeordnet (noch nicht gespeichert). Mit **rotem Minus**: Sein gespeichertes Foto ist zum Entkoppeln vorgemerkt ([Kapitel 6](06-fotos-importieren.md#foto-entkoppeln-löschen)). |
| **Foto** | grüner Punkt = Foto ist **im SVWS-Server gespeichert**, roter Punkt = kein Foto. Wird für die angezeigten Zeilen nachgeladen. |
| **Einw.** | Einwilligungsstatus „Foto“ — siehe [Kapitel 13](13-einwilligungen-datenschutz.md). |

## Eine Zeile auswählen

Ein **Klick** auf eine Zeile markiert den Schüler. Dann erscheinen im Kopfbereich sein
**gespeichertes** und ggf. sein **neu zugeordnetes** Foto. Ist der Schüler bereits zugeordnet,
**pulsiert** die Verknüpfung kurz gelb, und der Foto-Bereich springt bei Bedarf zur passenden
Kachel (siehe [Kapitel 7](07-zuordnen.md#verknüpfung-sichtbar-machen)).

Fehlt ein Foto, zeigt der Rahmen eine **Silhouette** als Platzhalter.

## Ein gespeichertes Foto direkt bearbeiten

Für einzelne Korrekturen müssen Sie nicht in den Bearbeiten-Modus wechseln. Es genügt:

![Rechtsklick-Menü einer Zeile mit den Einträgen zum gespeicherten Foto: bearbeiten, speichern unter, löschen](../assets/05-zeilenmenue.png)

- **Rechtsklick** auf die Zeile → **„Gespeichertes Foto bearbeiten…“**, oder
- **Doppelklick** auf die Vorschau **„Gespeichertes Foto“**.

Es öffnet sich derselbe [Bildeditor](08-foto-editor.md) wie sonst. **Übernehmen** schreibt das Foto
sofort für **diesen einen Schüler** zurück; die Vorschau aktualisiert sich anschließend. Der
Eintrag ist ausgegraut, wenn kein Foto gespeichert ist oder Sie im **Nur-Lese-Modus** arbeiten.

## Ein gespeichertes Foto herunterladen

Rechtsklick auf die Zeile → **„Gespeichertes Foto speichern unter…“**. In der Desktop-App sowie in
Chrome und Edge öffnet sich ein Speichern-Dialog, in Firefox startet ein Download; vorgeschlagen
wird **`Nachname_Vorname.jpg`**.

Gespeichert wird das Bild **genau so, wie es in der Datenbank liegt** — es wird nicht erneut
umgerechnet. Der Eintrag ist ausgegraut, solange zu der Zeile kein Foto hinterlegt ist. Ein
Schreibrecht brauchen Sie dafür nicht.

## Gespeicherte Fotos löschen

> [!CAUTION]
> **Löschen ist endgültig.** Gelöschte Fotos sind im SVWS-Server **weg** — es gibt dort weder
> Papierkorb noch frühere Fassung, und SVWS Foto hält keine Kopie. Beide Wege fragen deshalb
> zusätzlich nach und verlangen ein ausdrückliches Häkchen.

![Rückfrage „Fotos endgültig löschen“ mit Warnhinweis, Anzahl der betroffenen Schüler und Pflicht-Häkchen](../assets/05-fotos-loeschen.png)

- **Ein Foto:** Rechtsklick auf die Zeile → **„Gespeichertes Foto löschen…“**.
- **Alle Fotos der aktuellen Filterung:** Schaltfläche **„Fotos der Filterung löschen…“** unten
  rechts unter der Liste. Sie wirkt genau auf die gerade angezeigten Schüler, die ein Foto haben —
  grenzen Sie also vorher sauber ein und prüfen Sie die im Dialog genannte Anzahl.

Beide Einträge sind ausgegraut, wenn kein Foto vorhanden ist oder Sie im **Nur-Lese-Modus**
arbeiten. Nach dem Löschen zeigt die Spalte **Foto** wieder einen roten Punkt.

> [!TIP]
> **Wann der Bearbeiten-Modus trotzdem sinnvoll ist:** Für **viele** Fotos auf einmal — dort gibt
> es Kachelansicht, Stapelverarbeitung und das gebündelte Zurückschreiben (siehe
> [Kapitel 6](06-fotos-importieren.md#bereits-gespeicherte-fotos-bearbeiten)).

## Hinweis zur Leistung

Die Filterung läuft vollständig **im Programm** (der SVWS-Server bietet dafür keine Suche).

Die Spalte **Foto** ist der teuerste Teil der Liste: Der SVWS-Server hat keinen Abruf, der nur
„hat Foto ja/nein“ liefert — er liefert immer die vollständigen Stammdaten **samt Bild**. Deshalb
wird der Fotostatus nur für die **gerade angezeigten** Zeilen ermittelt, und einmal ermittelte
Ergebnisse werden für die Sitzung gemerkt. Je enger Sie filtern, desto schneller ist die Liste da.
