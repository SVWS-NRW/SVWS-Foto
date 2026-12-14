import type { PersonEintrag } from '@/shared/types/domain.types';
import { PhotoAssignmentService } from '@/shared/services/photo-assignment.service';
import { buildPersonenschluessel } from './personenschluessel';
import type { BildimportEintrag, MetaXmlEintrag } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/**
 * Kapselt die automatischen Zuordnungsstrategien zwischen importierten
 * Fotodateien und Personen — Schülern wie Lehrkräften. Die manuelle
 * Nachbearbeitung liegt im {@link PhotoAssignmentService}.
 *
 * Der Dienst kennt nur {@link PersonEintrag}: Name, Vorname, Geburtsdatum. Mehr
 * braucht keine der Strategien, und mehr zu verlangen hieße, den Lehrermodus
 * ohne Not auszuschließen.
 *
 * Enthält bewusst keinerlei Vue- oder API-Abhängigkeit, um isolierte
 * Unit-Tests ohne Mocking von HTTP oder Reaktivität zu ermöglichen.
 *
 * Mehrdeutigkeiten (zwei Personen mit demselben Abgleichsschlüssel) führen
 * nie zu einer Zuordnung — die Kachel bleibt rot und muss manuell zugewiesen
 * werden. Das ist der gewollte Prüfschritt vor dem
 * Sammel-Speichern.
 */
export class PhotoMatchingService {
  constructor(private readonly assignment: PhotoAssignmentService = new PhotoAssignmentService()) {}

  /**
   * Ordnet Kacheln zu, indem der Dateiname ohne Endung als Schüler-ID
   * interpretiert wird (Modus "Fotos über Dateinamen zuordnen").
   *
   * @param tiles - aktuell geladene Foto-Kacheln
   * @param students - Auswahlliste des aktiven Schuljahresabschnitts
   * @returns neue Kachel-Liste mit aktualisiertem Zuordnungsstatus
   */
  matchByFilename(
    tiles: readonly PhotoTileViewModel[],
    students: readonly PersonEintrag[]
  ): PhotoTileViewModel[] {
    const byId = new Map(students.map((student) => [String(student.id), student]));
    return tiles.map((tile) => {
      const student = byId.get(tile.fileNameWithoutExtension.trim());
      return student === undefined ? tile : this.assignment.markAssigned(tile, student);
    });
  }

  /**
   * Ordnet Kacheln über die ID-Spalte der `Bildimport.txt` zu.
   *
   * Name, Klasse und Geburtsdatum der Datei dienen nur der
   * Plausibilitätsprüfung: weicht der Nachname vom SVWS-Datensatz ab, wird
   * nicht zugeordnet.
   *
   * @param tiles - aktuell geladene Foto-Kacheln
   * @param eintraege - geparste Zeilen der `Bildimport.txt`
   * @param students - Auswahlliste des aktiven Schuljahresabschnitts
   */
  matchByBildimportListe(
    tiles: readonly PhotoTileViewModel[],
    entries: readonly BildimportEintrag[],
    students: readonly PersonEintrag[]
  ): PhotoTileViewModel[] {
    const byId = new Map(students.map((student) => [student.id, student]));
    const byDateiname = this.indexByDateiname(entries);

    return tiles.map((tile) => {
      const entry = byDateiname.get(comparable(tile.fileName));
      if (entry === undefined) {
        return tile;
      }
      const student = byId.get(entry.id);
      if (student === undefined || !this.isPlausible(student, entry.nachname)) {
        return tile;
      }
      return this.assignment.markAssigned(tile, student);
    });
  }

  /**
   * Ordnet Kacheln über Nachname + Vorname + Geburtsdatum aus der `meta.xml`
   * zu (Fotografen-CD).
   *
   * @param tiles - aktuell geladene Foto-Kacheln
   * @param eintraege - geparste Datensätze der `meta.xml`
   * @param students - Auswahlliste des aktiven Schuljahresabschnitts
   * @remarks Die Zuordnung scheitert, wenn Name oder
   *          Geburtsdatum von den SVWS-Daten abweichen.
   */
  matchByMetaXml(
    tiles: readonly PhotoTileViewModel[],
    entries: readonly MetaXmlEintrag[],
    students: readonly PersonEintrag[]
  ): PhotoTileViewModel[] {
    const bySchluessel = this.indexBySchluessel(students);
    const byDateiname = this.indexByDateiname(entries);

    return tiles.map((tile) => {
      const entry = byDateiname.get(comparable(tile.fileName));
      if (entry === undefined) {
        return tile;
      }
      const student = bySchluessel.get(buildPersonenschluessel(entry));
      return student === undefined ? tile : this.assignment.markAssigned(tile, student);
    });
  }

  /** Doppelte Dateinamen sind mehrdeutig und werden vollständig verworfen. */
  private indexByDateiname<T extends { readonly dateiname: string }>(entries: readonly T[]): Map<string, T> {
    const index = new Map<string, T>();
    const ambiguous = new Set<string>();
    for (const entry of entries) {
      const schluessel = comparable(entry.dateiname);
      if (index.has(schluessel)) {
        ambiguous.add(schluessel);
      }
      index.set(schluessel, entry);
    }
    ambiguous.forEach((schluessel) => index.delete(schluessel));
    return index;
  }

  /** Doppelte Personenschlüssel sind mehrdeutig und werden vollständig verworfen. */
  private indexBySchluessel(students: readonly PersonEintrag[]): Map<string, PersonEintrag> {
    const index = new Map<string, PersonEintrag>();
    const ambiguous = new Set<string>();
    for (const student of students) {
      const schluessel = buildPersonenschluessel(student);
      if (index.has(schluessel)) {
        ambiguous.add(schluessel);
      }
      index.set(schluessel, student);
    }
    ambiguous.forEach((schluessel) => index.delete(schluessel));
    return index;
  }

  private isPlausible(student: PersonEintrag, nachnameFromFile: string): boolean {
    if (nachnameFromFile.trim() === '') {
      return true;
    }
    return comparable(student.nachname.trim()) === comparable(nachnameFromFile.trim());
  }
}

/**
 * Vergleichsform eines Namens: Unicode-NFC und Kleinschreibung. macOS und viele
 * ZIP-Programme liefern Umlaute zerlegt (NFD), SVWS und Textdateien
 * zusammengesetzt (NFC) — ohne Angleichung fände „Mühlrad_Max.jpg“ sich selbst nicht.
 */
function comparable(text: string): string {
  return text.normalize('NFC').toLowerCase();
}
