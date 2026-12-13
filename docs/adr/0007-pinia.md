# ADR 0007: Geteilter Zustand mit Pinia

## Status

Akzeptiert

## Kontext

Der Arbeitsbereich ist zweigeteilt: links die Personenliste, rechts die eingelesenen Fotos.
Beide Seiten müssen denselben Zustand sehen — welche Kachel welcher Person zugeordnet ist, welche
Zeile markiert ist, wohin die Gegenseite scrollen soll. Dazu kommen Sitzung (Rechte je
Personenkreis), Schuljahresabschnitt, die geladenen Listen und der gewählte Personenkreis
(Schüler oder Lehrkräfte).

## Entscheidung

- Geteilter Zustand liegt in **Pinia-Stores** unter `src/stores/`:
  `session`, `school-year`, `student-list`, `teacher-list`, `person-mode`, `photo-staging`.
- Stores **halten nur Zustand**. Jede Berechnung — Zuordnen, Auswahl, sichtbare Kacheln,
  Kandidaten — liegt in einem Service; die Action ruft ihn auf und übernimmt das Ergebnis
  (`this.$patch(service.x(this.$state, …))`).
- `person-list.facade.ts` liefert den Listen-Store des **aktiven** Personenkreises. Er wird bei
  jedem Zugriff neu bestimmt, damit nach einem Wechsel nichts im falschen Store landet.
- Features, die einander nicht kennen dürfen, verständigen sich über den Store statt über einen
  Import (Beispiel: Ablegen eines Webcam-Standbilds auf eine Zeile der Personenliste).
- Zustand, den nur eine Komponente braucht, bleibt im Composable dieser Komponente.

## Konsequenzen

- Die Fachlogik der Stores ist über die Services ohne Pinia testbar; die Store-Tests prüfen nur
  die Verdrahtung.
- Zwei Anliegen bekommen getrennte Felder. Ein gemeinsames Feld für die Puls-Animation und das
  Mitscrollen führte dazu, dass im Bearbeiten-Modus mit der Animation auch das Scrollen ausfiel.
- Composable-Tests, die Stores brauchen, erzeugen eine eigene Pinia-Instanz
  (`shared/testing/with-setup.ts`).
