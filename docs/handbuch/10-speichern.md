# 10 · In die Datenbank übertragen (Speichern)

[Zurück zur Übersicht](../index.md)

Zugeordnete Fotos sind zunächst nur **vorgemerkt**. Mit **„In Datenbank übertragen“** werden
**alle** zugeordneten Fotos gemeinsam in der SVWS-Datenbank gespeichert.

![Rückmeldung „12 Foto(s) gespeichert“ nach dem Übertragen; die gespeicherten Kacheln sind verschwunden](../assets/10-speichern.png)

## Speichern auslösen

1. Prüfen, dass die gewünschten Fotos zugeordnet sind (grünes Häkchen an der Kachel, Foto-Symbol mit Haken in der Spalte „Zuord.“).
2. Auf **„In Datenbank übertragen“** in der Werkzeugleiste klicken. Die Schaltfläche zeigt die
   **Anzahl** der zu speichernden Fotos.
3. Eine Fortschrittsanzeige läuft; danach erscheint eine kurze **Rückmeldung** (z. B. „12 Foto(s)
   gespeichert“).

Im Modus *Importieren* verschwinden die gespeicherten Kacheln danach aus dem Foto-Bereich; was nicht
gespeichert werden konnte, bleibt stehen.

## Was dabei passiert

Für jedes zugeordnete Foto:

1. Eine etwaige **Bearbeitung** (Zuschnitt, Drehung, Korrekturen) wird jetzt auf das Originalfoto
   angewendet.
2. Das Foto wird auf die eingestellte **Zielgröße** gebracht (siehe
   [Einstellungen](12-einstellungen.md#zielgröße)).
3. Die Fotos werden **in Blöcken** zu 25 an den Server übertragen.

Nach dem Speichern wird der **Fotostatus** in der Liste aktualisiert (der Punkt in der Spalte „Foto“
wird grün).

## Rückmeldung und übersprungene Fotos

Konnten einzelne Fotos nicht gespeichert werden, nennt die Rückmeldung die **Anzahl übersprungener**
Fotos. Mögliche Gründe:

- **Mehrere Fotos für dieselbe Person** — solche Konflikte werden übersprungen (pro Person ist nur
  ein Foto möglich).
- Eine Bilddatei konnte nicht gelesen oder verarbeitet werden.

## Wenn der Server einen Block ablehnt

Ein Block wird vom Server **ganz oder gar nicht** gespeichert. Lehnt der Server einen Block ab,
bricht die Übertragung an dieser Stelle ab. Die Meldung nennt, **wie viele Fotos vorher schon
gespeichert wurden**, und den Grund der Ablehnung, z. B.:

> 25 Fotos wurden gespeichert, danach lehnte der Server ab: …

Die bereits gespeicherten Fotos gelten als erledigt und werden bei einem zweiten Versuch nicht noch
einmal übertragen. Beheben Sie die Ursache und klicken Sie erneut auf **„In Datenbank übertragen“**.

## Schreibrecht

Ohne das passende Änderungsrecht ist das Speichern nicht möglich — für Schülerfotos
**„Schüler Individualdaten / Ändern“**, für Lehrerfotos **„Lehrerdaten / Ändern“**. Fehlen beide,
kommt die Anmeldung gar nicht erst zustande; fehlt nur eines, zeigt die Statusleiste im betroffenen
Personenkreis **Nur-Lese-Modus**. Siehe
[Kapitel 3 · Anmeldung](03-anmeldung.md#benötigte-berechtigung).

> [!WARNING]
> **Lehrerfotos werden einzeln übertragen:** Der SVWS-Server kennt für Lehrkräfte keinen
> Sammelabruf. Im Lehrermodus wird deshalb Bild für Bild gespeichert — bricht die Übertragung ab,
> sind die bis dahin übertragenen Fotos bereits gespeichert. Siehe
> [Kapitel 15](15-lehrermodus.md#speichern-ein-wichtiger-unterschied).

> [!TIP]
> **Vor dem Ordnerwechsel speichern:** Ein neuer Ordner ersetzt die aktuellen Kacheln und verwirft
> **nicht gespeicherte** Zuordnungen.
