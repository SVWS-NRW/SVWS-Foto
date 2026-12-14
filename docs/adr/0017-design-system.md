# ADR 0017: Design-System der SVWS-Apps

## Status

Akzeptiert. Ersetzt [ADR 0016](0016-design.md).

## Kontext

SVWS Foto gehört zur Familie eigenständiger SVWS-Apps (u. a. SVWS-Prognos, SVWS-Import). Für sie
gilt ein gemeinsames Design-System:
[ADR 0017 von SVWS-Prognos](https://github.com/SVWS-NRW/SVWS-Prognos/blob/master/docs/adr/0017-design-system.md).
Es baut auf PrimeVue 4 mit dem Preset Aura und der Primärfarbe **Emerald** auf und definiert alle
Farben als eigene CSS-Variablen, statt sich auf PrimeVue-interne Tokens zu verlassen.

SVWS Foto hatte bisher ein eigenes Design (Lara mit blauem Akzent, ADR 0016), weil Grün im
Arbeitsbereich eine fachliche Bedeutung trägt. Ein einheitliches Erscheinungsbild der SVWS-Apps
hat jetzt Vorrang; die fachliche Farbsemantik bleibt trotzdem erhalten.

## Entscheidung

SVWS Foto übernimmt das Design-System der SVWS-Apps:

- PrimeVue-Preset **Aura**, Primärfarbe Emerald (`#059669` hell, `#34d399` dunkel), Preset
  `SvwsAuraDesktop` in `src/app/plugins/primevue.ts`.
- Die **gemeinsame Tokenliste** (`--accent`, `--accent-hover`, `--bg-a`, `--bg-b`, `--surface`,
  `--app-bg`, `--app-accent`, `--app-ink`, `--app-border`) mit den Werten der Prognos-ADR für hell
  (`:root`) und dunkel (`:root.dark`) in `src/app/styles/theme.css`, dazu `--p-primary-color` und
  `--p-primary-hover-color` und der Emerald-Hintergrundverlauf auf `body`.
- **Dunkelmodus** über die Klasse `dark` an `<html>`; die Wahl `'light' | 'dark' | 'system'` steht
  im `localStorage` unter dem gemeinsamen Schlüssel `dark-mode`. Ein Wert unter dem früheren
  Schlüssel `svws-theme` wird einmalig übernommen. Das Inline-Skript in `index.html` setzt die
  Klasse vor dem ersten Anstrich.
- Native Pfeile in Zahlenfeldern sind ausgeblendet.
- Komponenten verwenden ausschließlich diese Variablen, keine `--p-*`-Farben.

Ergänzungen von SVWS Foto, wie die Prognos-ADR sie für app-eigene Tokens vorsieht (Präfix
`--foto-`):

- **Fachliche Farbsemantik**, unabhängig vom Akzent:

  | Token                                       | Farbe             | Bedeutung                                              |
  | ------------------------------------------- | ----------------- | ------------------------------------------------------ |
  | `--foto-ok`, `--foto-ok-ink`                | Grün              | zugeordnet, gespeichertes Foto, Einwilligung liegt vor |
  | `--foto-selected-bg`, `--foto-selected-ink` | Hellgrün          | Zeilenauswahl und Ablageziel beim Ziehen               |
  | `--foto-edited`, `--foto-warning`           | Orange            | Foto wurde bearbeitet, Hinweis                         |
  | `--foto-link`                               | Gelb (pulsierend) | Verknüpfung zwischen Foto und Zeile                    |
  | `--foto-pending`                            | Gelb              | Einwilligung nicht abgefragt                           |
  | `--foto-danger`                             | Rot               | kein Foto, zum Entkoppeln markiert, Fehler             |

  Eine Hervorhebung setzt immer Hintergrund **und** Schriftfarbe, damit sie in beiden
  Erscheinungsbildern lesbar bleibt.

- **Desktop-Dichte**: 14-px-Grundschrift, dichte Tabellenzeilen, kleinere Eckenradien, kompakte
  Formularfelder, schlanke Scrollleisten, knappe Schatten, kein Markieren von UI-Text. Die
  Prognos-Regel, im Browser die Schrift auf 80 % zu verkleinern, übernimmt SVWS Foto nicht.
- **Dunkle Flächen Emerald-getönt**: Die Flächenpalette (`surface`) des Presets ist im Dunkelmodus
  auf die Werte der Tokenliste abgestimmt (900 = `--surface`, 700 = `--app-border`), damit
  PrimeVue-Komponenten zu den eigenen Flächen passen.
- Das App-Symbol (`build/icon.png`, `build/icon.ico`) und das Logo in der Oberfläche sind Emerald.

## Konsequenzen

- SVWS Foto sieht aus wie die übrigen SVWS-Apps; die Theme-Wahl teilt denselben Schlüssel.
- Akzent und fachliches Grün liegen farblich nah beieinander. Unterschieden wird über Form und
  Ort: Haken, Punkte und Zeilenhervorhebung tragen die Bedeutung, der Akzent markiert Bedienelemente.
- Die Tokenliste muss von Hand mit den übrigen SVWS-Apps abgeglichen werden.
- Updates des Aura-Presets kommen ohne weiteres an; Farben der App hängen nicht davon ab.
- Die Screenshots im Handbuch zeigen das helle Erscheinungsbild.
