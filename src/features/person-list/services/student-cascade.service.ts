import type { Klasse, Kurs, SchuelerListeEintrag } from '@/shared/types/domain.types';
import type { StudentFilter } from '@/shared/types/student-filter.types';
import { KatalogKennungService } from './katalog-kennung.service';

/** Was die Kaskade zum Bereinigen eines Filters kennen muss. */
export interface CascadeBestand {
  readonly klassen: readonly Klasse[];
  readonly kurse: readonly Kurs[];
  readonly students: readonly SchuelerListeEintrag[];
}

/**
 * Die Kaskade der Auswahllisten: Jahrgang schränkt Klassen **und** Kurse ein,
 * eine gewählte Klasse schränkt die Kurse weiter ein.
 *
 * Da die Kataloge keine Jahrgangs- oder Klassen-Referenz tragen, wird die
 * Zugehörigkeit aus den Schülerdaten abgeleitet (ein Schüler kennt seine
 * Klasse, seinen Jahrgang und seine Kurse).
 */
export class StudentCascadeService {
  constructor(private readonly kennungen: KatalogKennungService = new KatalogKennungService()) {}

  /**
   * Klassen, die zum gewählten Jahrgang gehören.
   *
   * @param klassen - vollständiger Klassenkatalog
   * @param students - Auswahlliste des Abschnitts
   * @param idJahrgang - gewählter Jahrgang oder `null` (dann alle Klassen)
   */
  availableKlassen(
    klassen: readonly Klasse[],
    students: readonly SchuelerListeEintrag[],
    idJahrgang: number | null
  ): Klasse[] {
    if (idJahrgang === null) {
      return this.kennungen.uniqueByKennung(klassen);
    }
    const allowed = new Set(
      students.filter((student) => student.idJahrgang === idJahrgang).map((student) => student.idKlasse)
    );
    return this.kennungen.uniqueByKennung(klassen.filter((klasse) => allowed.has(klasse.id)));
  }

  /**
   * Kurse, die zur aktuellen Auswahl passen: bei gewählter Klasse nur deren
   * Kurse, sonst bei gewähltem Jahrgang nur dessen Kurse, sonst alle.
   *
   * @param kurse - vollständiger Kurskatalog
   * @param students - Auswahlliste des Abschnitts
   * @param idJahrgang - gewählter Jahrgang oder `null`
   * @param idKlasse - gewählte Klasse oder `null`
   */
  availableKurse(
    kurse: readonly Kurs[],
    students: readonly SchuelerListeEintrag[],
    idJahrgang: number | null,
    idKlasse: number | null
  ): Kurs[] {
    if (idKlasse === null && idJahrgang === null) {
      return this.kennungen.uniqueByKennung(kurse);
    }
    const relevant = students.filter((student) =>
      idKlasse !== null ? student.idKlasse === idKlasse : student.idJahrgang === idJahrgang
    );
    const allowed = new Set(relevant.flatMap((student) => student.kurse));
    return this.kennungen.uniqueByKennung(kurse.filter((kurs) => allowed.has(kurs.id)));
  }

  /**
   * Setzt einen einzelnen Filterwert und bereinigt die abhängigen Filter: Eine
   * Klasse außerhalb des neuen Jahrgangs fällt weg, ein Kurs, der nicht mehr zur
   * Jahrgang/Klasse-Auswahl passt, ebenso.
   *
   * @param current - der bisherige Filter
   * @param key - der geänderte Filter
   * @param value - sein neuer Wert
   * @param bestand - Kataloge und Schüler des Abschnitts
   * @returns der neue, in sich stimmige Filter
   */
  withChange<K extends keyof StudentFilter>(
    current: StudentFilter,
    key: K,
    value: StudentFilter[K],
    bestand: CascadeBestand
  ): StudentFilter {
    let next: StudentFilter = { ...current, [key]: value };
    if (key === 'idJahrgang' && !this.isKlasseErlaubt(next, bestand)) {
      next = { ...next, idKlasse: null };
    }
    if ((key === 'idJahrgang' || key === 'idKlasse') && !this.isKursErlaubt(next, bestand)) {
      next = { ...next, idKurs: null };
    }
    return next;
  }

  private isKlasseErlaubt(filter: StudentFilter, bestand: CascadeBestand): boolean {
    if (filter.idKlasse === null) {
      return true;
    }
    const klassen = this.availableKlassen(bestand.klassen, bestand.students, filter.idJahrgang);
    return klassen.some((klasse) => klasse.id === filter.idKlasse);
  }

  private isKursErlaubt(filter: StudentFilter, bestand: CascadeBestand): boolean {
    if (filter.idKurs === null) {
      return true;
    }
    const kurse = this.availableKurse(bestand.kurse, bestand.students, filter.idJahrgang, filter.idKlasse);
    return kurse.some((kurs) => kurs.id === filter.idKurs);
  }
}
