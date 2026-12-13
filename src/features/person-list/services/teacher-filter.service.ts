import type { LehrerListeEintrag } from '@/shared/types/domain.types';
import type { PersonRowViewModel } from '../types/person-list.types';
import type { TeacherFilter } from '@/shared/types/teacher-filter.types';

/**
 * Clientseitige Filterung, Suche und Sortierung der Lehrerliste.
 *
 * Gegenstück zum {@link ./student-filter.service.ts | StudentFilterService},
 * mit einem entscheidenden Unterschied: **Es gibt keine Sperre „erst
 * eingrenzen".** Der Bestand eines Kollegiums kommt samt Fotostatus in einem
 * einzigen Abruf; die Zurückhaltung, die bei mehreren tausend Schülern nötig
 * ist, wäre hier reine Schikane.
 *
 * Wie dort: reine Funktionen ohne Vue-Bezug, damit sie ohne DOM prüfbar sind.
 */
export class TeacherFilterService {
  /**
   * Wendet alle aktiven Filter an. Filter sind konjunktiv verknüpft (UND).
   *
   * @param lehrer - vollständige Lehrerliste
   * @param filter - aktive Filterwerte der Filterleiste
   * @param personIdsWithPhoto - IDs derer, an denen ein Foto hängt
   * @returns die passenden Einträge in Eingabereihenfolge
   */
  apply(
    lehrer: readonly LehrerListeEintrag[],
    filter: TeacherFilter,
    personIdsWithPhoto: ReadonlySet<number>
  ): LehrerListeEintrag[] {
    const suchtext = filter.suchtext.trim().toLowerCase();

    return lehrer.filter(
      (entry) =>
        this.matchesSichtbarkeit(entry, filter) &&
        this.matchesPersonalTyp(entry, filter.personalTyp) &&
        this.matchesFoto(entry, filter, personIdsWithPhoto) &&
        this.matchesSuchtext(entry, suchtext)
    );
  }

  /**
   * Die im Bestand vorkommenden Personaltypen — je einmal, alphabetisch.
   *
   * Der Katalog wird aus den Daten abgeleitet und nicht fest verdrahtet: Welche
   * Typen eine Schule führt, entscheidet die Schule.
   *
   * @param lehrer - vollständige Lehrerliste
   */
  availablePersonalTypen(lehrer: readonly LehrerListeEintrag[]): string[] {
    const typen = new Set(lehrer.map((entry) => entry.personalTyp.trim()).filter((typ) => typ !== ''));

    return [...typen].sort((a, b) => a.localeCompare(b, 'de'));
  }

  /**
   * Sortiert nach Nachname, dann Vorname — wie im Schülermodus.
   *
   * @remarks `localeCompare` mit deutscher Sortierreihenfolge (Umlaute).
   */
  sortByNachname(lehrer: readonly LehrerListeEintrag[]): LehrerListeEintrag[] {
    return [...lehrer].sort(
      (a, b) => a.nachname.localeCompare(b.nachname, 'de') || a.vorname.localeCompare(b.vorname, 'de')
    );
  }

  /**
   * Baut die Anzeigezeilen: Kürzel als Merkmal, Fotostatus anheften.
   *
   * @param lehrer - bereits gefilterte und sortierte Lehrkräfte
   * @param personIdsWithPhoto - IDs derer, an denen ein Foto hängt
   */
  toRows(
    lehrer: readonly LehrerListeEintrag[],
    personIdsWithPhoto: ReadonlySet<number>
  ): PersonRowViewModel[] {
    return lehrer.map((entry) => ({
      id: entry.id,
      nachname: entry.nachname,
      vorname: entry.vorname,
      merkmal: entry.kuerzel,
      hasFoto: personIdsWithPhoto.has(entry.id),
    }));
  }

  /** `aktiv` verlangt beide Kennzeichen, `sichtbar` nur eines, `alle` keines. */
  private matchesSichtbarkeit(entry: LehrerListeEintrag, filter: TeacherFilter): boolean {
    if (filter.sichtbarkeit === 'alle') {
      return true;
    }
    if (filter.sichtbarkeit === 'sichtbar') {
      return entry.istSichtbar;
    }
    return entry.istSichtbar && entry.istAktiv;
  }

  private matchesPersonalTyp(entry: LehrerListeEintrag, personalTyp: string | null): boolean {
    return personalTyp === null || entry.personalTyp === personalTyp;
  }

  private matchesFoto(
    entry: LehrerListeEintrag,
    filter: TeacherFilter,
    personIdsWithPhoto: ReadonlySet<number>
  ): boolean {
    if (filter.fotoStatus === 'alle') {
      return true;
    }
    return personIdsWithPhoto.has(entry.id) === (filter.fotoStatus === 'mit');
  }

  /** Das Kürzel zählt mit — im Kollegium ist es der gebräuchlichste Bezeichner. */
  private matchesSuchtext(entry: LehrerListeEintrag, suchtext: string): boolean {
    if (suchtext === '') {
      return true;
    }

    return `${entry.nachname} ${entry.vorname} ${entry.kuerzel}`.toLowerCase().includes(suchtext);
  }
}
