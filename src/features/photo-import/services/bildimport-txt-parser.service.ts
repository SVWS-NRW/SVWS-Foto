import { normalizeDate } from '@/shared/utils/normalize-date';
import type { BildimportEintrag } from '../types/photo-import.types';

/** Ergebnis des Parsens einer `Bildimport.txt`. */
export interface BildimportParseResult {
  readonly entries: readonly BildimportEintrag[];
  /** 1-basierte Nummern der Zeilen, die nicht gedeutet werden konnten. */
  readonly ignoredLines: readonly number[];
}

/** Feste Spaltenreihenfolge der `Bildimport.txt`. */
const SPALTEN = 6;

/**
 * Parst die `Bildimport.txt` (Semikolon-getrennt, feste Spaltenreihenfolge
 * `ID;Nachname;Vorname;Geburtsdatum;Klasse;Dateiname`).
 *
 * Der Parser ist bewusst tolerant: eine optionale Kopfzeile, Leerzeilen sowie
 * einzelne fehlerhafte Zeilen führen nicht zum Abbruch — sie werden gemeldet,
 * damit der Anwender die restlichen Fotos trotzdem zuordnen kann.
 */
export class BildimportTxtParserService {
  /**
   * Zerlegt den Dateiinhalt in Einträge.
   *
   * @param content - vollständiger Textinhalt der `Bildimport.txt`
   * @returns gültige Einträge und die Nummern ignorierter Zeilen
   */
  parse(content: string): BildimportParseResult {
    const entries: BildimportEintrag[] = [];
    const ignoredLines: number[] = [];

    content.split(/\r?\n/).forEach((line, index) => {
      if (line.trim() === '' || this.isHeaderLine(line)) {
        return;
      }
      const entry = this.parseLine(line);
      if (entry === null) {
        ignoredLines.push(index + 1);
        return;
      }
      entries.push(entry);
    });

    return { entries, ignoredLines };
  }

  /** Erkennt die (optionale) Kopfzeile `ID;Nachname;...` unabhängig von der Schreibweise. */
  private isHeaderLine(line: string): boolean {
    return /^\s*id\s*;/i.test(line);
  }

  private parseLine(line: string): BildimportEintrag | null {
    const felder = line.split(';').map((feld) => feld.trim());
    if (felder.length < SPALTEN) {
      return null;
    }
    const [rohId, nachname, vorname, rohGeburtsdatum, klasse, dateiname] = felder as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    const id = Number.parseInt(rohId, 10);
    if (!Number.isSafeInteger(id) || !/^\d+$/.test(rohId) || dateiname === '') {
      return null;
    }
    return {
      id,
      nachname,
      vorname,
      geburtsdatum: normalizeDate(rohGeburtsdatum),
      klasse,
      dateiname,
    };
  }
}
