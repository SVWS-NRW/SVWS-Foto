import { PhotoAutoMatchService } from '../services/photo-auto-match.service';
import type { PhotoImportContext } from './usePhotoImportContext';
import type { PhotoImportMode, PhotoWorkflowMode } from '../types/photo-import.types';

/** Moduswechsel und Aufräumen des Foto-Imports (Teil von `usePhotoImport`). */
export interface PhotoImportWorkflow {
  /** Wechselt den Import-Modus und wendet ihn auf die geladenen Kacheln an. */
  setMode(next: PhotoImportMode): void;
  /**
   * Führt die automatische Zuordnung des aktiven Modus erneut aus — nur
   * innerhalb der **Filterung**; die ganze Liste geht für den Trockenlauf mit.
   */
  applyMode(): void;
  /**
   * Wechselt den übergeordneten Arbeitsmodus (Import ↔ Bearbeiten) und räumt
   * die bisher geladenen Kacheln/Objekt-URLs auf, damit sich beide Modi nicht
   * vermischen.
   */
  setWorkflowMode(next: PhotoWorkflowMode): void;
  /**
   * Verwirft den gesamten Arbeitsstand: geöffneter Ordner **und** Kacheln.
   *
   * Gedacht für den Wechsel des Personenkreises: Eine Kachel, die einer
   * Schülerin zugeordnet ist, darf im Lehrermodus nicht stehenbleiben —
   * dieselbe Kennung meint dort jemand anderen. Der Arbeitsmodus bleibt.
   */
  discardWorkingState(): void;
  /** Leert die geladenen Kacheln/Objekt-URLs (z. B. nach Filterwechsel im Bearbeiten-Modus). */
  clearLoadedPhotos(): void;
}

/**
 * Moduswechsel des Foto-Imports.
 *
 * @param ctx - gemeinsamer Kontext von `usePhotoImport`
 */
export function usePhotoImportWorkflow(ctx: PhotoImportContext): PhotoImportWorkflow {
  const autoMatch = new PhotoAutoMatchService();
  const { state } = ctx;

  const applyMode = (): void => {
    const alle = ctx.staging.aktiveListe();
    const visible = autoMatch.visiblePersons(alle, ctx.visibleIds?.());
    ctx.assignment.runAutoMatch(state.mode.value, visible, state.folder.value, alle);
  };
  const clearLoadedPhotos = (): void => {
    state.errorMessage.value = null;
    ctx.tiles.clear();
    ctx.assignment.setTiles([]);
  };
  const setWorkflowMode = (next: PhotoWorkflowMode): void => {
    if (next === state.workflowMode.value) {
      return;
    }
    state.workflowMode.value = next;
    ctx.staging.setEditMode(next === 'edit');
    state.folder.value = null;
    clearLoadedPhotos();
  };

  return {
    setMode: (next): void => {
      state.mode.value = next;
      applyMode();
    },
    applyMode,
    setWorkflowMode,
    discardWorkingState: (): void => {
      state.folder.value = null;
      clearLoadedPhotos();
    },
    clearLoadedPhotos,
  };
}
