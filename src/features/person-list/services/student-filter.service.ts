import type { Klasse, SchuelerListeEintrag } from '@/shared/types/domain.types';
import type { StudentFilter } from '@/shared/types/student-filter.types';
import { KatalogKennungService } from './katalog-kennung.service';

/**
 * Clientseitige Filterung und Suche der einmalig geladenen Schülerliste.
 *
 * Die SVWS-Auswahllisten-Endpunkte bieten keine serverseitigen Query-Parameter
 * (siehe docs/adr/0009), daher liegt die gesamte Filterlogik hier — bewusst als reine
 * Funktion ohne Vue-Bezug, damit sie für große Schulen isoliert
 * performance-getestet werden kann. Die Kaskade der Auswahllisten steht im
 * `StudentCascadeService`, Sortierung und Anzeigezeilen im `StudentRowsService`.
 */
export class StudentFilterService {
  constructor(private readonly kennungen: KatalogKennungService = new KatalogKennungService()) {}

  /**
   * Meldet, ob der Filter die Liste tatsächlich **einschränkt**.
   *
   * Der Status zählt bewusst **nicht** dazu: er ist mit "Aktiv" vorbelegt und
   * wäre sonst immer gesetzt. Gemeint ist eine bewusste Eingrenzung durch
   * Suchtext, Jahrgang, Klasse oder Kurs. Die Schülerliste zeigt erst dann
   * Zeilen — eine ganze Schule auf einmal ist weder übersichtlich noch billig
   * (der Fotostatus hängt daran).
   *
   * `showAll` zählt ebenfalls: Es ist zwar keine Eingrenzung, aber die
   * ausdrückliche Ansage, die ganze Schule sehen zu wollen.
   *
   * @param filter - der wirksame Filter (bei Suchtext der entprellte Wert)
   */
  isRestricting(filter: StudentFilter): boolean {
    return (
      filter.showAll ||
      filter.suchtext.trim() !== '' ||
      filter.idJahrgang !== null ||
      filter.idKlasse !== null ||
      filter.idKurs !== null
    );
  }

  /**
   * Wendet alle aktiven Filter an. Filter sind konjunktiv verknüpft (UND).
   *
   * @param students - vollständige Auswahlliste des Abschnitts
   * @param filter - aktive Filterwerte der Filterleiste
   * @param klassen - Klassenkatalog; löst gleichnamige Klassen mit auf
   * @returns die passenden Einträge in Eingabereihenfolge
   */
  apply(
    students: readonly SchuelerListeEintrag[],
    filter: StudentFilter,
    klassen: readonly Klasse[] = []
  ): SchuelerListeEintrag[] {
    const suchtext = filter.suchtext.trim().toLowerCase();
    const idsKlasse = this.kennungen.gleichbenannteIds(klassen, filter.idKlasse);
    return students.filter(
      (student) =>
        this.matchesStatus(student, filter.idsStatus) &&
        this.matchesKlasse(student, idsKlasse) &&
        this.matchesJahrgang(student, filter.idJahrgang) &&
        this.matchesKurs(student, filter.idKurs) &&
        this.matchesSuchtext(student, suchtext)
    );
  }

  /** Mehrfachauswahl: leer = alle Status, sonst muss der Status enthalten sein. */
  private matchesStatus(student: SchuelerListeEintrag, idsStatus: readonly number[]): boolean {
    return idsStatus.length === 0 || idsStatus.includes(student.status);
  }

  private matchesKlasse(student: SchuelerListeEintrag, idsKlasse: ReadonlySet<number> | null): boolean {
    return idsKlasse === null || idsKlasse.has(student.idKlasse);
  }

  private matchesJahrgang(student: SchuelerListeEintrag, idJahrgang: number | null): boolean {
    return idJahrgang === null || student.idJahrgang === idJahrgang;
  }

  /** Einzelauswahl: leer = alle, sonst muss der Schüler im gewählten Kurs liegen. */
  private matchesKurs(student: SchuelerListeEintrag, idKurs: number | null): boolean {
    return idKurs === null || student.kurse.includes(idKurs);
  }

  private matchesSuchtext(student: SchuelerListeEintrag, suchtext: string): boolean {
    if (suchtext === '') {
      return true;
    }
    return `${student.nachname} ${student.vorname}`.toLowerCase().includes(suchtext);
  }
}
