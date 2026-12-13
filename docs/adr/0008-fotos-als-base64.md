# ADR 0008: Fotos als Base64, Sammel-PATCH ohne Teilerfolg

## Status

Akzeptiert

## Kontext

Die SVWS-API hat **keinen Datei-Upload-Endpunkt**. Ein Foto ist ein Base64-kodiertes JPEG im Feld
`foto` der Stammdaten. Das ist nicht gewählt, sondern durch die Schnittstelle vorgegeben, und es
hat Folgen für Speichern, Lesen und Löschen:

- Für Schülerinnen und Schüler gibt es einen Sammel-Endpunkt `PATCH /schueler/stammdaten`
  (Array). Ein Aufruf gelingt **ganz oder gar nicht**; einen Teilerfolg innerhalb eines Aufrufs
  gibt es nicht.
- Für Lehrkräfte gibt es **keinen** Sammel-PATCH, nur `PATCH /lehrer/{id}/stammdaten`.
- Es gibt keinen Endpunkt, der nur „hat ein Foto ja/nein“ liefert. `POST /schueler/stammdaten`
  antwortet immer mit den vollständigen Stammdaten **samt Bild**.
- Viele Base64-Bilder in einem JSON-Rumpf stoßen an Größenbeschränkungen von Server und
  vorgeschalteten Proxys.

## Entscheidung

- **Vor dem Speichern** wird jedes Foto auf die Zielgröße gerechnet (längere Seite 160–500 px,
  Vorgabe 500) und als JPEG kodiert. Damit bleibt ein Foto bei wenigen Dutzend Kilobyte.
- **Schülerfotos** werden in Blöcken zu **25** gespeichert (`BATCH_CHUNK_SIZE`). Lehnt der Server
  einen Block ab, **bricht der Lauf ab**. Die Meldung nennt, wie viele Fotos vorher bereits
  gespeichert wurden („25 Fotos wurden gespeichert, danach lehnte der Server ab: …“); diese
  Fotos gelten in der Oberfläche als gespeichert und werden bei einem zweiten Versuch nicht noch
  einmal geschrieben.
- **Lehrerfotos** werden einzeln gespeichert (Blockgröße 1). Bricht der Lauf ab, sind die bis
  dahin übertragenen Fotos gespeichert; das Handbuch weist darauf hin.
- Die Blockgröße steht im Vertrag der API-Schicht (`PersonFotoApi.chunkSize`), nicht beim
  Aufrufer.
- **Löschen** nutzt denselben Endpunkt mit `foto: null`. Es ist endgültig (kein Papierkorb im
  Server, keine Kopie in der Anwendung) und deshalb zweistufig: Warnhinweis plus Pflicht-Häkchen.
  Der Vermerk „kein Foto“ wird erst nach der bestätigten Antwort je Block gesetzt.
- **Fotostatus** der Schülerliste: nicht beim Anmelden für die ganze Schule, sondern nur für die
  gerade sichtbaren Zeilen, in Blöcken zu 50, höchstens drei Anfragen gleichzeitig, mit einer
  Merkliste bereits geprüfter Kennungen. Im Lehrermodus genügen zwei Abrufe für das ganze
  Kollegium.
- Ein heruntergeladenes Foto („Speichern unter…“) wird **unverändert** aus den Base64-Daten
  geschrieben, ohne erneute Kodierung.

## Konsequenzen

- Die Anmeldung bleibt kurz; früher dauerte sie wegen des Fotostatus der ganzen Schule (bei
  1.000 Schülern zwanzig Anfragen mit zusammen 30–50 MB) spürbar.
- Die Schülerliste zeigt erst Zeilen, wenn eingegrenzt wurde ([ADR 0009](0009-filtern-im-client.md)).
- Nach einem Abbruch weiß der Anwender, was auf dem Server steht.
- Ein schlanker Endpunkt für den Fotostatus und ein Sammel-PATCH für Lehrkräfte wären Sache des
  SVWS-Servers; kämen sie, beträfe die Umstellung nur die API-Schicht.
