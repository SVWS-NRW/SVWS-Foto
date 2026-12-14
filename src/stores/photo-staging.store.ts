import { defineStore } from 'pinia';
import { PhotoAssignmentService } from '@/shared/services/photo-assignment.service';
import { PhotoStagingService } from '@/shared/services/photo-staging.service';
import { PhotoSelectionService } from '@/shared/services/photo-selection.service';
import { useStudentListStore } from './student-list.store';
import { useTeacherListStore } from './teacher-list.store';
import { usePersonModeStore } from './person-mode.store';
import { pulseTimer } from './pulse-timer';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { PhotoStagingState, PulseOrigin } from '@/shared/types/photo-staging.types';
import type { PersonEintrag } from '@/shared/types/domain.types';

/**
 * Nutzlast-Kennung beim Ziehen des Webcam-Standbilds auf eine Schülerzeile.
 * Liegt hier, weil beide Seiten (Webcam-Bereich und Schülerliste) ohnehin
 * diesen Store kennen — ein Feature-Import wäre ein Zyklus.
 */
export const WEBCAM_DRAG_TYPE = 'application/x-webcam-capture';

const staging = new PhotoStagingService();
const selection = new PhotoSelectionService();
const assignment = new PhotoAssignmentService();

/**
 * Geteilter Zustand der manuellen Foto-Zuordnung — von beiden Bereichen
 * genutzt: die Kachelansicht (Fotos) und die Schülerliste (↔-Symbol,
 * Auswahl). Der Store hält nur den Zustand; berechnet wird im
 * {@link PhotoStagingService}, {@link PhotoSelectionService} und
 * {@link PhotoAssignmentService} — alle aus `shared/`, denn Stores importieren
 * nichts aus `features/`.
 */
export const usePhotoStagingStore = defineStore('photoStaging', {
  state: (): PhotoStagingState => ({
    tiles: [],
    selectedTileIds: [],
    selectionAnchorId: null,
    selectedPersonId: null,
    webcamTargetId: null,
    pulsePersonId: null,
    pulseOrigin: null,
    focusPersonId: null,
    focusOrigin: null,
    focusTick: 0,
    isEditMode: false,
    showEditedOnly: false,
    candidateIds: [],
    isListFromPhotos: false,
  }),
  getters: {
    /** Die einzeln markierte Kachel — bei Mehrfachauswahl `null` (sperrt jede Zuordnung). */
    selectedTileId: (state): string | null => selection.selectedTileId(state.selectedTileIds),
    /** Die angezeigten Kacheln (Filter „nur bearbeitete“); der Bestand bleibt vollständig. */
    visibleTiles: (state): readonly PhotoTileViewModel[] =>
      staging.visibleTiles(state.tiles, state.showEditedOnly),
    /** `true`, sobald mehr als eine Kachel markiert ist. */
    hasMultiSelection: (state): boolean => state.selectedTileIds.length >= 2,
    /** Anzahl aktuell markierter Kacheln. */
    selectedTileCount: (state): number => state.selectedTileIds.length,
    /** IDs der Schüler, denen in dieser Sitzung ein Foto zugeordnet ist. */
    assignedPersonIds: (state): ReadonlySet<number> => staging.assignedPersonIds(state.tiles),
    /** IDs der Schüler, deren Foto zum Entkoppeln (Löschen) markiert ist. */
    decoupledPersonIds: (state): ReadonlySet<number> => staging.decoupledPersonIds(state.tiles),
    assignedCount: (state): number => staging.countByStatus(state.tiles, 'assigned'),
    unassignedCount: (state): number => staging.countByStatus(state.tiles, 'unassigned'),
  },
  actions: {
    /**
     * Verwirft den gesamten Arbeitsstand samt laufendem Puls — beim Abmelden,
     * damit keine Zuordnung oder Löschmarkierung in die nächste Sitzung gerät.
     */
    reset(): void {
      pulseTimer.cancel();
      this.$reset();
    },
    /** Schaltet den Bearbeiten-Modus (unterdrückt u. a. das Pulsieren). */
    setEditMode(active: boolean): void {
      this.isEditMode = active;
    },
    /**
     * Entfernt Kacheln aus dem Bestand (erfolgreich geschriebene Fotos). Die
     * Objekt-URLs gehören `usePhotoTiles` — wer hier entfernt, gibt sie dort frei.
     */
    removeTiles(ids: readonly string[]): void {
      this.$patch(staging.withoutTiles(this.$state, ids));
    },
    /** Übernimmt die Kandidaten des Zuordnungs-Trockenlaufs. */
    setCandidateIds(ids: readonly number[]): void {
      this.$patch(staging.withCandidates(ids, this.isListFromPhotos));
    },
    /** Baut die Personenliste aus den geladenen Fotos auf bzw. wieder nicht. */
    setListFromPhotos(aktiv: boolean): void {
      this.isListFromPhotos = aktiv;
    },
    /** Schaltet die Anzeige auf bearbeitete Fotos um bzw. wieder zurück. */
    setShowEditedOnly(aktiv: boolean): void {
      this.showEditedOnly = aktiv;
    },
    /** Übernimmt neu eingelesene Kacheln und verwirft die bisherige Auswahl. */
    setTiles(tiles: PhotoTileViewModel[]): void {
      this.$patch(staging.withTiles(tiles));
    },
    /** Einzelauswahl (normaler Klick): ersetzt die Auswahl durch diese Kachel. */
    selectTile(tileId: string | null): void {
      this.$patch(selection.selectTile(this.$state, tileId));
    },
    /** Strg/Cmd-Klick: schaltet eine einzelne Kachel in der Auswahl an/aus. */
    toggleTileSelection(tileId: string): void {
      this.$patch(selection.toggleTile(this.$state, tileId));
    },
    /** Shift-Klick: wählt den zusammenhängenden Bereich vom Anker bis zur Kachel. */
    extendSelectionTo(tileId: string): void {
      this.$patch(selection.extendSelectionTo(this.$state, tileId));
    },
    /** Meldet, dass das aufgenommene Standbild diesem Schüler gehören soll. */
    requestWebcamAssign(idSchueler: number): void {
      this.webcamTargetId = idSchueler;
    },
    /** Nimmt den Wunsch zurück — nach dem Speichern oder bei einem Fehler. */
    clearWebcamRequest(): void {
      this.webcamTargetId = null;
    },
    /** Markiert einen Schüler (im Bearbeiten-Modus samt seiner Kachel). */
    selectPerson(idSchueler: number | null): void {
      this.$patch(selection.selectPerson(this.$state, idSchueler));
    },
    /** Verwirft eine Markierung, deren Person nicht mehr in der Liste steht. */
    keepOnlyVisibleSelection(visibleIds: readonly number[]): void {
      const patch = selection.keepVisibleSelection(this.$state, visibleIds);
      if (patch !== null) {
        this.$patch(patch);
      }
    },
    /** Hebt Kachel- und Schülerauswahl auf (nach einer Zuordnung über Auswahl). */
    clearSelection(): void {
      this.$patch({ selectedTileIds: [], selectionAnchorId: null, selectedPersonId: null });
    },
    /**
     * Lässt die Verknüpfung eines Schülers kurz gelb pulsieren und merkt sich
     * **immer** das Ziel, zu dem die Gegenseite scrollen soll.
     */
    focusLink(idSchueler: number, origin: PulseOrigin): void {
      const { patch, isPulsing } = selection.focusLink(this.$state, idSchueler, origin);
      this.$patch(patch);
      if (isPulsing) {
        pulseTimer.restart(() => this.$patch({ pulsePersonId: null, pulseOrigin: null }));
      }
    },
    /** Liefert die einem Schüler zugeordnete Kachel (oder `null`). */
    tileForPerson(idSchueler: number): PhotoTileViewModel | null {
      return staging.tileForPerson(this.tiles, idSchueler);
    },
    /** Markiert eine einzelne Kachel zum Entkoppeln (Löschen) bzw. hebt es auf. */
    markTileForDeletion(tileId: string, value: boolean): void {
      this.tiles = staging.markedForDeletion(this.tiles, tileId, value);
    },
    /** Markiert ALLE geladenen Kacheln zum Entkoppeln bzw. hebt es auf. */
    markAllForDeletion(value: boolean): void {
      this.tiles = staging.markedForDeletion(this.tiles, null, value);
    },
    /** Aktualisiert Vorschau-URL und Bearbeitungs-Kennzeichen einer Kachel. */
    updateTilePreview(tileId: string, previewUrl: string, isEdited: boolean): void {
      this.$patch(staging.withPreview(this.$state, tileId, previewUrl, isEdited));
    },
    /** Ordnet eine Kachel einem Schüler-Objekt zu (1:1 erzwungen). */
    assignByPerson(tileId: string, student: PersonEintrag): void {
      this.tiles = assignment.assignManually(this.tiles, tileId, student);
    },
    /**
     * Ordnet eine Kachel einer Personen-ID zu — aufgelöst über die Liste des
     * **aktiven** Modus: Dieselbe Zahl meint in beiden Listen jemand anderen.
     */
    assign(tileId: string, idPerson: number): void {
      const person = this.aktiveListe().find((entry) => entry.id === idPerson);
      if (person !== undefined) {
        this.assignByPerson(tileId, person);
      }
    },
    /** Die Personen des aktiven Modus. */
    aktiveListe(): readonly PersonEintrag[] {
      return usePersonModeStore().isTeacherMode
        ? useTeacherListStore().lehrer
        : useStudentListStore().students;
    },
    /** Hebt die Zuordnung einer Kachel auf. */
    unassignTile(tileId: string): void {
      this.tiles = assignment.unassign(this.tiles, tileId);
    },
    /** Hebt die Zuordnung des einem Schüler zugeordneten Fotos auf. */
    unassignPerson(idSchueler: number): void {
      const tile = this.tileForPerson(idSchueler);
      if (tile !== null) {
        this.unassignTile(tile.id);
      }
    },
    /** Hebt alle Zuordnungen auf. */
    unassignAll(): void {
      this.tiles = assignment.unassignAll(this.tiles);
    },
  },
});
