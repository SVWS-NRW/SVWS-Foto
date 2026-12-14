# ADR 0009: Filtern und Suchen im Client

## Status

Akzeptiert

## Kontext

Die SVWS-API bietet für die Schülerliste keine serverseitige Filterung und keine Suche. Die
Auswahlliste `GET /schueler/abschnitt/{id}/auswahlliste` liefert alle Schülerinnen und Schüler
eines Schuljahresabschnitts samt der Kataloge für Klassen, Kurse und Jahrgänge. Der Fotostatus
einer Zeile ist dagegen teuer ([ADR 0008](0008-fotos-als-base64.md)).

In den gelieferten Katalogen kommen außerdem Dubletten vor (dieselbe Klasse mehrfach mit
verschiedenen IDs). Der Server liefert, was in der Datenbank steht.

## Entscheidung

- Die Auswahlliste wird **einmal** beim Anmelden bzw. Abschnittswechsel geladen; Klassen, Kurse
  und Jahrgänge kommen aus derselben Antwort. Nur der Statuskatalog wird separat abgefragt.
- **Alle Filter laufen im Client** in reinen Services (`student-filter.service.ts` und die
  Dienste daneben): Namenssuche, Status (Vorgabe „Aktiv“), Jahrgang, Klasse, Kurs. Die Suche
  wird um 250 ms verzögert ausgewertet, die übrigen Filter sofort.
- Die Filter bauen aufeinander auf (Jahrgang → Klasse → Kurs); eine nicht mehr passende Auswahl
  wird entfernt.
- **Erst eingrenzen, dann sehen:** Die Schülerliste zeigt erst Zeilen, wenn über Jahrgang, Klasse,
  Kurs oder Suchtext eingegrenzt wurde. Die Vorgabe „Aktiv“ zählt nicht als Eingrenzung. Der
  Schalter **„Alle Schüler“** hebt die Sperre ausdrücklich auf; die übrigen Filter wirken weiter.
- **Dubletten in Katalogen:** Angezeigt wird je Kennung **ein** Eintrag, gefiltert wird aber über
  **alle** gleichnamigen IDs. Nur zu entdoppeln ließe die Schüler des ausgeblendeten Zwillings
  verschwinden.
- Im Lehrermodus gibt es keine Sperre, weil der Fotostatus des Kollegiums in einem Zug mitkommt;
  dort gibt es zusätzlich den Filter „mit/ohne Foto“. Im Schülermodus fehlt er bewusst, weil der
  Status nur für bereits gesehene Zeilen bekannt ist.

## Konsequenzen

- Filtern ist ohne Netzlatenz und vollständig unit-getestet.
- Die ganze Auswahlliste liegt im Speicher. Für übliche Schulgrößen ist das unkritisch; für sehr
  große Systeme ist das Verhalten nicht gemessen.
- Die Sperre „erst eingrenzen“ ist eine Folge der Fotostatus-Kosten, kein Selbstzweck. Gäbe es
  einen schlanken Status-Endpunkt, könnte sie entfallen.
