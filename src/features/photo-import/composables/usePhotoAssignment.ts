import { ref, computed, type ComputedRef, type Ref } from 'vue';
import { PhotoMatchingService } from '../services/photo-matching.service';
import { PhotoAutoMatchService } from '../services/photo-auto-match.service';
import type { BildimportTxtParserService } from '../services/bildimport-txt-parser.service';
import type { MetaXmlParserService } from '../services/meta-xml-parser.service';
import type { PhotoImportMode } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { FolderContents } from '@/shared/services/photo-folder-reader.service';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import type { PersonEintrag } from '@/shared/types/domain.types';

interface AssignmentDeps {
  matching?: PhotoMatchingService;
  bildimportParser?: BildimportTxtParserService;
  metaXmlParser?: MetaXmlParserService;
}

/** Reaktiver Zustand und Aktionen der Foto-Zuordnung (Rückgabe von {@link usePhotoAssignment}). */
export interface PhotoAssignment {
  /** Alle Kacheln des geteilten Zustands. */
  readonly tiles: ComputedRef<PhotoTileViewModel[]>;
  /** Hinweis des letzten Zuordnungslaufs (fehlende Datei, „außerhalb der Filterung“ …). */
  readonly hint: Ref<string | null>;
  /** Alle Personen, die die geladenen Fotos meinen — unabhängig von der Filterung. */
  readonly candidateIds: ComputedRef<ReadonlySet<number>>;
  readonly unassignedCount: ComputedRef<number>;
  readonly assignedCount: ComputedRef<number>;
  /** Übernimmt frisch eingelesene Kacheln (verwirft die bisherige Zuordnung). */
  setTiles(next: PhotoTileViewModel[]): void;
  /**
   * Wendet die zum Modus passende automatische Strategie an — nur auf die
   * sichtbaren `personen`; `alle` dient dem Trockenlauf (Kandidaten, Hinweis).
   */
  runAutoMatch(
    mode: PhotoImportMode,
    personen: readonly PersonEintrag[],
    folder: FolderContents | null,
    alle?: readonly PersonEintrag[]
  ): void;
  /** Weist eine Kachel manuell einer Person zu (1:1 erzwungen). */
  assignManually(tileId: string, student: PersonEintrag): void;
  /** Hebt die Zuordnung einer Kachel auf. */
  unassign(tileId: string): void;
}

/**
 * Reaktiver Zustand und Aktionen der automatischen Foto-Zuordnung.
 *
 * Der Kachelzustand liegt im geteilten {@link usePhotoStagingStore}, damit ihn
 * auch die Schülerliste (↔-Symbol) sieht. Dieses Composable orchestriert nur;
 * die Strategien und der Trockenlauf liegen im {@link PhotoAutoMatchService}.
 */
export function usePhotoAssignment(deps: AssignmentDeps = {}): PhotoAssignment {
  const matching = deps.matching ?? new PhotoMatchingService();
  const autoMatch = new PhotoAutoMatchService(matching, deps.bildimportParser, deps.metaXmlParser);
  const store = usePhotoStagingStore();
  const hint = ref<string | null>(null);

  function runAutoMatch(
    mode: PhotoImportMode,
    personen: readonly PersonEintrag[],
    folder: FolderContents | null,
    alle: readonly PersonEintrag[] = personen
  ): void {
    const result = autoMatch.run(mode, store.tiles, personen, folder, alle);
    store.tiles = result.tiles;
    store.setCandidateIds(result.candidateIds);
    hint.value = result.hint;
  }

  return {
    tiles: computed(() => store.tiles),
    hint,
    candidateIds: computed<ReadonlySet<number>>(() => new Set(store.candidateIds)),
    unassignedCount: computed(() => store.unassignedCount),
    assignedCount: computed(() => store.assignedCount),
    setTiles: (next): void => {
      store.setTiles(next);
      hint.value = null;
    },
    runAutoMatch,
    assignManually: (tileId, student) => store.assignByPerson(tileId, student),
    unassign: (tileId) => store.unassignTile(tileId),
  };
}
