import { PhotoMatchingService } from './photo-matching.service';
import { BildimportTxtParserService } from './bildimport-txt-parser.service';
import { MetaXmlParserService } from './meta-xml-parser.service';
import type { PhotoImportMode } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { FolderContents } from '@/shared/services/photo-folder-reader.service';
import type { PersonEintrag } from '@/shared/types/domain.types';

/** Ergebnis einer Strategie: neue Kacheln und ihr eigener Hinweis. */
interface MatchErgebnis {
  readonly tiles: PhotoTileViewModel[];
  readonly hint: string | null;
}

/** Ergebnis eines automatischen Zuordnungslaufs samt Trockenlauf. */
export interface AutoMatchErgebnis extends MatchErgebnis {
  /** Wen die geladenen Fotos meinen — unabhängig von der Filterung. */
  readonly candidateIds: number[];
}

/**
 * Die automatischen Zuordnungs-Strategien der Import-Modi.
 *
 * **Die Zuordnung folgt der Filterung.** Getroffen wird nur, wen die Liste
 * links gerade zeigt. Zusätzlich läuft dieselbe Strategie als
 * **Trockenlauf** gegen die Gesamtliste: Die Differenz sagt, wie viele Fotos
 * zu Personen außerhalb der Filterung gehören, und welche Personen die
 * geladenen Fotos überhaupt meinen. Der Trockenlauf verdoppelt bewusst keine
 * Parser-Logik; er benutzt dieselbe Strategie und kann deshalb nicht von ihr
 * abweichen.
 */
export class PhotoAutoMatchService {
  constructor(
    private readonly matching: PhotoMatchingService = new PhotoMatchingService(),
    private readonly bildimportParser: BildimportTxtParserService = new BildimportTxtParserService(),
    private readonly metaXmlParser: MetaXmlParserService = new MetaXmlParserService()
  ) {}

  /**
   * Wendet die zum Modus passende Strategie an und wertet den Trockenlauf aus.
   *
   * @param mode - gewählter Import-Modus
   * @param ausgangslage - die aktuellen Kacheln (bleiben unverändert)
   * @param personen - die gerade **sichtbaren** Personen (Filterung)
   * @param folder - eingelesener Ordnerinhalt (für Begleitdateien)
   * @param alle - die **ganze** Liste des Personenkreises
   * @returns neue Kacheln, Kandidaten und Hinweis (Strategie und „außerhalb“)
   */
  run(
    mode: PhotoImportMode,
    ausgangslage: readonly PhotoTileViewModel[],
    personen: readonly PersonEintrag[],
    folder: FolderContents | null,
    alle: readonly PersonEintrag[]
  ): AutoMatchErgebnis {
    const result = this.apply(mode, ausgangslage, personen, folder);
    const candidateIds = this.apply(mode, ausgangslage, alle, folder)
      .tiles.filter((tile) => tile.assignedPersonId !== null)
      .map((tile) => tile.assignedPersonId as number);
    const visibleIds = new Set(personen.map((person) => person.id));
    const outsideIds = [...new Set(candidateIds)].filter((id) => !visibleIds.has(id));
    // Der Hinweis der Strategie (fehlende Datei, fehlerhafte Zeilen) darf nicht
    // verlorengehen — beides kann gleichzeitig zutreffen.
    const hint = verbinde(
      result.hint,
      outsideIds.length === 0
        ? null
        : `${outsideIds.length} Foto(s) gehören zu Personen außerhalb der Filterung und wurden nicht zugeordnet.`
    );
    return { tiles: result.tiles, candidateIds, hint };
  }

  /**
   * Die Personen, die die Filterung gerade zeigt.
   *
   * @param alle - die ganze Liste des Personenkreises
   * @param visibleIds - Kennungen der sichtbaren Zeilen; ohne Angabe gelten alle
   */
  visiblePersons(
    alle: readonly PersonEintrag[],
    visibleIds: readonly number[] | undefined
  ): readonly PersonEintrag[] {
    if (visibleIds === undefined) {
      return alle;
    }
    const visible = new Set(visibleIds);
    return alle.filter((person) => visible.has(person.id));
  }

  /** Führt eine Strategie aus, **ohne** etwas zu verändern. */
  apply(
    mode: PhotoImportMode,
    ausgangslage: readonly PhotoTileViewModel[],
    personen: readonly PersonEintrag[],
    folder: FolderContents | null
  ): MatchErgebnis {
    if (mode === 'filenameId') {
      return { tiles: this.matching.matchByFilename(ausgangslage, personen), hint: null };
    }
    if (mode === 'bildimportTxt') {
      return this.applyBildimport(ausgangslage, personen, folder);
    }
    if (mode === 'metaXml') {
      return this.applyMetaXml(ausgangslage, personen, folder);
    }
    return { tiles: [...ausgangslage], hint: null };
  }

  private applyBildimport(
    ausgangslage: readonly PhotoTileViewModel[],
    personen: readonly PersonEintrag[],
    folder: FolderContents | null
  ): MatchErgebnis {
    if (folder?.bildimportTxt == null) {
      return { tiles: [...ausgangslage], hint: 'Im gewählten Ordner wurde keine Bildimport.txt gefunden.' };
    }
    const { entries, ignoredLines } = this.bildimportParser.parse(folder.bildimportTxt);
    return {
      tiles: this.matching.matchByBildimportListe(ausgangslage, entries, personen),
      hint:
        ignoredLines.length > 0
          ? `${ignoredLines.length} Zeile(n) der Bildimport.txt waren fehlerhaft.`
          : null,
    };
  }

  private applyMetaXml(
    ausgangslage: readonly PhotoTileViewModel[],
    personen: readonly PersonEintrag[],
    folder: FolderContents | null
  ): MatchErgebnis {
    if (folder?.metaXml == null) {
      return { tiles: [...ausgangslage], hint: 'Im gewählten Ordner wurde keine meta.xml gefunden.' };
    }
    try {
      const { entries } = this.metaXmlParser.parse(folder.metaXml);
      return { tiles: this.matching.matchByMetaXml(ausgangslage, entries, personen), hint: null };
    } catch {
      return { tiles: [...ausgangslage], hint: 'Die Datei meta.xml konnte nicht gelesen werden.' };
    }
  }
}

/** Fügt Hinweise zusammen; fehlende bleiben weg. */
function verbinde(...teile: readonly (string | null)[]): string | null {
  const vorhanden = teile.filter((teil): teil is string => teil !== null);
  return vorhanden.length === 0 ? null : vorhanden.join(' ');
}
