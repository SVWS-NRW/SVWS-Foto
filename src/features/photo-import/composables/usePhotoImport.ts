import { usePhotoImportContext } from './usePhotoImportContext';
import { usePhotoImportEditing, type PhotoImportEditing } from './usePhotoImportEditing';
import { usePhotoImportLoading, type PhotoImportLoading } from './usePhotoImportLoading';
import { usePhotoImportSave, type PhotoImportSave } from './usePhotoImportSave';
import { usePhotoImportWorkflow, type PhotoImportWorkflow } from './usePhotoImportWorkflow';
import type { PhotoAssignment } from './usePhotoAssignment';
import type { PhotoTiles } from './usePhotoTiles';
import type { ImportDeps, PhotoImportState } from './usePhotoImportContext';

/** Rückgabe von {@link usePhotoImport}. */
export type PhotoImport = PhotoImportState &
  PhotoImportEditing &
  Omit<PhotoImportWorkflow, 'applyMode'> &
  PhotoImportLoading &
  PhotoImportSave &
  Pick<
    PhotoAssignment,
    'candidateIds' | 'tiles' | 'hint' | 'unassignedCount' | 'assignedCount' | 'assignManually' | 'unassign'
  > &
  Pick<PhotoTiles, 'getOriginalBlob' | 'getEdit' | 'resetEdit'>;

/**
 * Orchestriert beide Arbeitsmodi der Foto-Verwaltung: Fotos aus einem Ordner
 * importieren und zuordnen (`import`) bzw. bereits gespeicherte Fotos bearbeiten
 * (`edit`).
 *
 * Der gemeinsame Blob-/Bearbeitungs-/Vorschau-Kern liegt in `usePhotoTiles`;
 * Moduswechsel, Laden, Bearbeiten und Sammel-Speichern in je einem
 * Teil-Composable auf demselben Kontext. Die Vorschau-URLs gibt
 * `usePhotoTiles` beim Verlassen des Scopes selbst frei.
 *
 * @param deps - austauschbare Abhängigkeiten (vor allem für Tests)
 */
export function usePhotoImport(deps: ImportDeps = {}): PhotoImport {
  const ctx = usePhotoImportContext(deps);
  const { assignment, tiles } = ctx;
  const { applyMode, ...workflow } = usePhotoImportWorkflow(ctx);
  return {
    ...ctx.state,
    ...usePhotoImportEditing(ctx),
    ...workflow,
    ...usePhotoImportLoading(ctx, applyMode),
    ...usePhotoImportSave(ctx),
    candidateIds: assignment.candidateIds,
    tiles: assignment.tiles,
    hint: assignment.hint,
    unassignedCount: assignment.unassignedCount,
    assignedCount: assignment.assignedCount,
    assignManually: assignment.assignManually,
    unassign: assignment.unassign,
    getOriginalBlob: tiles.getOriginalBlob,
    getEdit: tiles.getEdit,
    resetEdit: tiles.resetEdit,
  };
}
