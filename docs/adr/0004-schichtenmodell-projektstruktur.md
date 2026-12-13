# ADR 0004: Schichtenmodell und Projektstruktur

## Status

Akzeptiert

## Kontext

Eine Vue-Anwendung lädt dazu ein, Logik dort zu schreiben, wo sie gerade gebraucht wird: eine
Bedingung im Template, ein API-Aufruf in der Komponente, eine Berechnung im Store. Das ist am
Anfang bequem und wird teuer, sobald dieselbe Regel an zwei Stellen gilt oder getestet werden
soll. SVWS Foto enthält viel solcher Logik (Zuordnungsstrategien, Filter, Bildgeometrie,
Speicherplanung), die ohne Browser und ohne Server prüfbar sein muss.

## Entscheidung

### Vier Schichten

```text
Components (*.vue)          nur Darstellung und UI-Bedingungen (z. B. v-if="isLoading")
    ↓
Composables (use*.ts)       reaktiver UI-Zustand, orchestrieren Services
    ↓
Services (*.service.ts)     gesamte Fachlogik, reines TypeScript, kein Vue-Import
    ↓
API-Schicht (shared/api/)   einziger Zugang zum SVWS-Server
```

Jede Schicht kennt nur die darunterliegende. Pinia-Stores halten geteilten Zustand und rufen für
jede Berechnung einen Service auf ([ADR 0007](0007-pinia.md)). Plattformzugriffe liegen in
`shared/platform/` ([ADR 0003](0003-eine-codebasis-plattform-adapter.md)).

### Feature-Ordner

```text
src/
  app/        Einstieg, Router, PrimeVue-Konfiguration, Arbeitsbereich
  features/   <name>/{components,composables,services,types}
  shared/     api, platform, components, composables, services, types, utils
  stores/     Pinia-Stores, die mehrere Features teilen
```

- `shared/` und `stores/` importieren **nie** aus `features/`. Typen und reine Services, die
  ein Store braucht, liegen deshalb in `shared/`; Dienste mit Feature-Abhängigkeiten (etwa der
  `AuthService`) reicht der Aufrufer dem Store herein.
- Features importieren einander nur in einer Richtung. Der Abhängigkeitsgraph aus Features
  (je ein Knoten), Store-Dateien (je ein Knoten) und `shared/` ist zyklenfrei — Importe über
  einen Store zählen mit. `npm run check:graph` (`scripts/check-feature-graph.mjs`) prüft das
  in der CI. Was zwei Features brauchen, wandert nach `shared/`.

### Regeln für den Code

- **Eine Laufzeit-Einheit je Datei** (Klasse, Funktion, Komponente, Konstante). Typen, die Ein-
  und Ausgabe genau dieser Einheit beschreiben, dürfen in derselben Datei stehen; andere Typen
  stehen in `*.types.ts`.
- Richtwerte, per ESLint als Fehler erzwungen: Datei ≤ 200 Zeilen, Funktion ≤ 40 Zeilen,
  zyklomatische Komplexität ≤ 10, Verschachtelungstiefe ≤ 3. `<template>` bleibt bei rund
  80 Zeilen. Für Tests gelten die Größengrenzen nicht.
- TypeScript `strict`, kein `any`, `import type`, explizite Rückgabetypen.
- Bezeichner: Fachbegriffe der SVWS-API deutsch in deren Schreibweise (`nachname`, `kuerzel`,
  `SchuelerListeEintrag`), alles Technische englisch (`isBusy`, `targetSize`). Kein
  Sprachwechsel innerhalb eines Namens. Kommentare und JSDoc deutsch mit Umlauten.
- Jede exportierte Einheit in Services und Composables hat JSDoc; Kommentare erklären das Warum.
- **Jeder Service hat eine `*.spec.ts` daneben.** Die Coverage der Services muss in jeder
  Kennzahl mindestens 80 % betragen (`npm run test:coverage`, auch in der CI).

## Konsequenzen

- Fachregeln sind ohne DOM und ohne Server testbar; Komponenten bleiben klein und lesbar.
- Die Struktur erzeugt mehr, dafür kleinere Dateien. Wer eine Funktion sucht, findet sie über den
  Feature-Ordner und den Dateinamen.
- Die Grenzen werden maschinell geprüft (`npm run lint`), nicht nur im Review.
- Wird eine Regel bewusst gebrochen, steht die Begründung als Kommentar an der Stelle.
