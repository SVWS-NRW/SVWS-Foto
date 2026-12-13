import type { Klasse, SchuelerListeEintrag } from '@/shared/types/domain.types';
import type { StudentFilter } from '@/shared/types/student-filter.types';
import type { PersonRowViewModel } from '../types/person-list.types';
import { StudentFilterService } from './student-filter.service';

/** Alles, woraus die sichtbaren Zeilen der Schülerliste entstehen. */
export interface StudentRowsInput {
  readonly students: readonly SchuelerListeEintrag[];
  /** Der wirksame Filter (mit entprelltem Suchtext). */
  readonly filter: StudentFilter;
  readonly klassen: readonly Klasse[];
  /** IDs der Schüler mit gespeichertem Foto. */
  readonly fotoStatus: ReadonlySet<number>;
  /** „Liste aus den Fotos“ eingeschaltet? */
  readonly isListFromPhotos: boolean;
  /** Die Personen, die die geladenen Fotos meinen. */
  readonly candidateIds: readonly number[];
}

/**
 * Leitet die sichtbaren Zeilen der Schülerliste ab: Sperre, Auswahl,
 * Sortierung und Anzeigeform.
 */
export class StudentRowsService {
  constructor(private readonly filterService: StudentFilterService = new StudentFilterService()) {}

  /**
   * `true`, sobald eingegrenzt wurde — oder „Alle“ ausdrücklich gewählt ist.
   *
   * „Liste aus den Fotos“ zählt mit: Die geladenen Fotos **sind** die
   * Eingrenzung. Ohne das bliebe die Liste trotz Kandidaten leer.
   *
   * @param filter - der wirksame Filter
   * @param isListFromPhotos - ob die Liste den geladenen Fotos folgt
   */
  isUnlocked(filter: StudentFilter, isListFromPhotos: boolean): boolean {
    return isListFromPhotos || this.filterService.isRestricting(filter);
  }

  /**
   * Die anzuzeigenden Zeilen — leer, solange nicht eingegrenzt wurde.
   *
   * Bei „Liste aus den Fotos“ sind die übrigen Filter wirkungslos: Die
   * geladenen Fotos geben die Auswahl vor, nicht die Filterleiste.
   *
   * @param input - Bestand, Filter und Fotostatus
   */
  rows(input: StudentRowsInput): PersonRowViewModel[] {
    if (!this.isUnlocked(input.filter, input.isListFromPhotos)) {
      return [];
    }
    const gefiltert = input.isListFromPhotos
      ? input.students.filter((student) => input.candidateIds.includes(student.id))
      : this.filterService.apply(input.students, input.filter, input.klassen);
    return this.toRows(this.sortByNachname(gefiltert), input.klassen, input.fotoStatus);
  }

  /**
   * Sortiert nach Nachname, dann Vorname.
   *
   * @remarks `localeCompare` mit deutscher Sortierreihenfolge (Umlaute).
   */
  sortByNachname(students: readonly SchuelerListeEintrag[]): SchuelerListeEintrag[] {
    return [...students].sort(
      (a, b) => a.nachname.localeCompare(b.nachname, 'de') || a.vorname.localeCompare(b.vorname, 'de')
    );
  }

  /**
   * Baut die Anzeigezeilen: Klassenkürzel als Merkmal auflösen, Fotostatus
   * anheften. Die Form ist dieselbe wie im Lehrermodus — dort steht im Merkmal
   * das Kürzel der Lehrkraft.
   *
   * @param students - bereits gefilterte und sortierte Schüler
   * @param klassen - Klassenkatalog des Abschnitts
   * @param personIdsWithPhoto - IDs der Schüler mit gespeichertem Foto
   */
  toRows(
    students: readonly SchuelerListeEintrag[],
    klassen: readonly Klasse[],
    personIdsWithPhoto: ReadonlySet<number>
  ): PersonRowViewModel[] {
    const klassenById = new Map(klassen.map((klasse) => [klasse.id, klasse.kuerzel]));
    return students.map((student) => ({
      id: student.id,
      nachname: student.nachname,
      vorname: student.vorname,
      merkmal: klassenById.get(student.idKlasse) ?? '',
      hasFoto: personIdsWithPhoto.has(student.id),
    }));
  }
}
