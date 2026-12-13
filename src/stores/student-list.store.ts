import { defineStore } from 'pinia';
import { SchuelerApiService } from '@/shared/api/schueler-api.service';
import type {
  Jahrgang,
  Klasse,
  Kurs,
  PersonEintrag,
  SchuelerListeEintrag,
  SchuelerStatus,
} from '@/shared/types/domain.types';
import { EMPTY_FILTER, type StudentFilter } from '@/shared/types/student-filter.types';

/** Die Katalog-Anteile, die bereits mit der Auswahlliste geliefert werden. */
type ListenKataloge = Pick<StudentListCatalogs, 'klassen' | 'jahrgaenge' | 'kurse'>;

/** Die von der Filterleiste benötigten Katalogdaten des Abschnitts. */
export interface StudentListCatalogs {
  klassen: Klasse[];
  jahrgaenge: Jahrgang[];
  kurse: Kurs[];
  status: SchuelerStatus[];
}

interface StudentListState {
  students: SchuelerListeEintrag[];
  /** IDs der Schüler, an denen bereits ein Foto in SVWS gespeichert ist. */
  personIdsWithPhoto: number[];
  /**
   * IDs, deren Fotostatus bereits abgefragt wurde — mit **oder ohne** Treffer.
   * Ohne diese Merkliste würde jede Filteränderung die Schüler ohne Foto immer
   * wieder neu abfragen, und die Abfrage ist teuer (siehe `FotoStatusService`).
   */
  idsFotoGeprueft: number[];
  /**
   * Zähler, der bei jeder Änderung eines gespeicherten Fotos steigt. Die
   * Vorschau hängt sich daran, um nach dem Bearbeiten neu zu laden.
   */
  fotoVersion: number;
  /** Filterkataloge (Klassen/Jahrgänge/Kurse/Status) des aktiven Abschnitts. */
  catalogs: StudentListCatalogs;
  isLoading: boolean;
  /**
   * Aktiver Filter der Schülerliste. Liegt bewusst hier (nicht in der
   * Composable), damit BEIDE Bereiche denselben Filter sehen: die linke Liste
   * und der Bearbeiten-Modus des Foto-Bereichs, der genau diese gefilterten
   * Schüler lädt.
   */
  filter: StudentFilter;
  /** Einmalige Status-Vorbelegung ("Aktiv") bereits erfolgt? Verhindert, dass
   *  eine zweite Filter-Composable die Auswahl des Nutzers überschreibt. */
  filterInitialized: boolean;
}

/**
 * Cache der einmalig geladenen Schülerliste eines Abschnitts.
 *
 * Filterung und Suche laufen clientseitig auf dieser Liste (die SVWS-Endpunkte
 * bieten dafür keine Query-Parameter) — die Logik liegt im
 * `StudentFilterService`, nicht hier.
 */
export const useStudentListStore = defineStore('studentList', {
  state: (): StudentListState => ({
    students: [],
    personIdsWithPhoto: [],
    idsFotoGeprueft: [],
    fotoVersion: 0,
    catalogs: { klassen: [], jahrgaenge: [], kurse: [], status: [] },
    isLoading: false,
    filter: { ...EMPTY_FILTER },
    filterInitialized: false,
  }),
  getters: {
    /** Die Personen der Liste (gemeinsame Sicht mit dem Lehrer-Store, siehe `person-list.facade`). */
    persons: (state): readonly PersonEintrag[] => state.students,
    /** Schnelle Nachschlagemenge für das Foto-Statusicon. */
    fotoStatus: (state): ReadonlySet<number> => new Set(state.personIdsWithPhoto),
    /** IDs, deren Fotostatus schon feststeht. */
    fotoGeprueft: (state): ReadonlySet<number> => new Set(state.idsFotoGeprueft),
  },
  actions: {
    /** Übernimmt alle Filterkataloge des Abschnitts auf einmal. */
    setCatalogs(catalogs: StudentListCatalogs): void {
      this.catalogs = catalogs;
    },

    /** Setzt die mit der Auswahlliste gelieferten Kataloge (ohne Status). */
    setListenKataloge(kataloge: ListenKataloge): void {
      this.catalogs.klassen = kataloge.klassen;
      this.catalogs.jahrgaenge = kataloge.jahrgaenge;
      this.catalogs.kurse = kataloge.kurse;
    },

    /** Setzt den Schüler-Status-Katalog (separater Endpunkt). */
    setStatusKatalog(status: SchuelerStatus[]): void {
      this.catalogs.status = status;
    },

    /** Ersetzt den aktiven Filter (geteilt zwischen Liste und Bearbeiten-Modus). */
    setFilter(filter: StudentFilter): void {
      this.filter = filter;
    },

    /** Merkt sich, dass die einmalige Status-Vorbelegung erfolgt ist. */
    markFilterInitialized(): void {
      this.filterInitialized = true;
    },

    /**
     * Lädt die Auswahlliste eines Schuljahresabschnitts — samt der
     * mitgelieferten Kataloge Klassen/Jahrgänge/Kurse (spart drei Requests).
     *
     * @param idAbschnitt - ID des Schuljahresabschnitts
     */
    async load(idAbschnitt: number, api: SchuelerApiService = new SchuelerApiService()): Promise<void> {
      this.isLoading = true;
      try {
        const liste = await api.getSchuelerListe(idAbschnitt);
        this.students = liste.schueler;
        this.setListenKataloge(liste);
        // Anderer Abschnitt, andere Schüler — der bisherige Fotostatus gilt nicht mehr.
        this.personIdsWithPhoto = [];
        this.idsFotoGeprueft = [];
      } finally {
        this.isLoading = false;
      }
    },

    /**
     * Übernimmt das Ergebnis einer Fotostatus-Abfrage.
     *
     * @param geprueft - alle abgefragten IDs (auch die ohne Foto)
     * @param withPhoto - davon diejenigen mit gespeichertem Foto
     */
    mergeFotoStatus(geprueft: readonly number[], withPhoto: ReadonlySet<number>): void {
      this.idsFotoGeprueft = [...new Set([...this.idsFotoGeprueft, ...geprueft])];
      this.personIdsWithPhoto = [...new Set([...this.personIdsWithPhoto, ...withPhoto])];
    },

    /** Vermerkt, dass ein Schüler jetzt ein gespeichertes Foto besitzt. */
    markHasFoto(idSchueler: number): void {
      if (!this.personIdsWithPhoto.includes(idSchueler)) {
        this.personIdsWithPhoto.push(idSchueler);
      }
      if (!this.idsFotoGeprueft.includes(idSchueler)) {
        this.idsFotoGeprueft.push(idSchueler);
      }
      this.fotoVersion += 1;
    },

    /** Vermerkt, dass das gespeicherte Foto eines Schülers gelöscht wurde. */
    markHasNoFoto(idSchueler: number): void {
      this.personIdsWithPhoto = this.personIdsWithPhoto.filter((id) => id !== idSchueler);
      if (!this.idsFotoGeprueft.includes(idSchueler)) {
        this.idsFotoGeprueft.push(idSchueler);
      }
      this.fotoVersion += 1;
    },
  },
});
