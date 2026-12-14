# ADR 0016: Design — PrimeVue Lara mit Akzent „Dark Blue“

## Status

Ersetzt durch [ADR 0017](0017-design-system.md) (Design-System der SVWS-Apps).

## Kontext

SVWS Foto ist ein Arbeitswerkzeug für die Schulverwaltung: zwei dichte Bereiche nebeneinander,
viele Schaltflächen, eine Tabelle und ein Kachelraster. Es soll sich wie ein Desktop-Programm
anfühlen, nicht wie eine Website. Die übrigen SVWS-Werkzeuge nutzen ein eigenes Design-System auf
Basis von PrimeVue Aura mit Akzent „Emerald“.

Grün hat in SVWS Foto bereits eine feste fachliche Bedeutung (zugeordnet, gespeichert). Ein grüner
Akzent für Schaltflächen und Fokus würde mit dieser Bedeutung kollidieren.

## Entscheidung

- PrimeVue-Preset **Lara** mit überschriebenem Akzent (`primary`) aus der eingebauten
  Blau-Palette: Preset `SvwsLaraDarkBlue` in `src/app/plugins/primevue.ts`. Lara wirkt mit
  ruhigen Flächen und klaren Kanten am ehesten wie eine native Desktop-Oberfläche.
- Kleinere Eckenradien und kompaktere Formularfelder als im Web-Standard von Lara.
- Eigener **Dunkelmodus** über die Klasse `.app-dark`. Beim ersten Start folgt er dem
  Betriebssystem; die Wahl über die Sonne/Mond-Schaltfläche wird gespeichert.
- Das Design-System der übrigen SVWS-Werkzeuge (Aura/Emerald) wird **nicht** übernommen.
- **Feste Farbsemantik**, unabhängig vom Akzent über die primitiven Farb-Tokens:

  | Farbe | Bedeutung |
  |---|---|
  | Grün | zugeordnet, gespeichertes Foto, ausgewählte Kachel, Zeilenauswahl und Ablageziel beim Ziehen |
  | Orange | Foto wurde bearbeitet |
  | Gelb (pulsierend) | Verknüpfung zwischen Foto und Zeile |
  | Rot | kein Foto bzw. zum Entkoppeln markiert |

- Eine Hervorhebung setzt immer Hintergrund **und** Schriftfarbe, damit sie in beiden
  Erscheinungsbildern lesbar bleibt.
- Oberflächentexte und PrimeVue-Meldungen sind deutsch (eigene Locale).

## Konsequenzen

- SVWS Foto sieht anders aus als die übrigen SVWS-Werkzeuge. Das ist bewusst so: Die
  Farbsemantik des Arbeitsbereichs hat Vorrang vor einem einheitlichen Akzent.
- Ein Wechsel des Akzents ist eine Änderung an einer Stelle (Preset); die fachlichen Farben
  bleiben davon unberührt.
- Die Screenshots im Handbuch zeigen das helle Erscheinungsbild.
