import type { Ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { PhotoImportViewService } from '../services/photo-import-view.service';
import type { PersonPhotoRef, PhotoWorkflowMode } from '../types/photo-import.types';
import type { PhotoImport } from './usePhotoImport';

/** Eine Zeile der linken Liste, soweit die Werkzeugleiste sie braucht. */
type ListRow = PersonPhotoRef & { readonly hasFoto: boolean };

/** Die Befehle der Werkzeugleiste des Foto-Bereichs. */
export interface PhotoImportCommands {
  /** Wechselt den Arbeitsmodus; im Bearbeiten-Modus wird NICHT automatisch geladen. */
  changeWorkflow(next: PhotoWorkflowMode | null): void;
  /** Lädt die gespeicherten Fotos der aktuell gefilterten Personen (mit Foto). */
  reloadEditPhotos(): Promise<void>;
  /** Markiert ALLE geladenen Fotos zum Entkoppeln (mit Rückfrage). */
  decoupleAll(): void;
  /** Hebt alle Zuordnungen dieser Sitzung auf (mit Rückfrage). */
  unassignAll(): void;
  /** Verwirft den Arbeitsstand — mit Rückfrage nur, wenn etwas verloren ginge. */
  reset(): void;
  /** Speichert und meldet das Ergebnis. */
  save(targetSize: number): Promise<void>;
}

const view = new PhotoImportViewService();
const WARNUNG = { icon: 'pi pi-exclamation-triangle', rejectLabel: 'Abbrechen' } as const;

/**
 * Werkzeugleisten-Befehle samt Rückfragen und Ergebnis-Meldungen.
 *
 * @param photoImport - der Foto-Import des Bereichs
 * @param rows - die gefilterten Zeilen der linken Liste
 */
export function usePhotoImportCommands(
  photoImport: PhotoImport,
  rows: Ref<readonly ListRow[]>
): PhotoImportCommands {
  const ui: CommandUi = { staging: usePhotoStagingStore(), confirm: useConfirm() };
  const toast = useToast();
  return {
    changeWorkflow: (next): void => {
      if (next !== null && next !== photoImport.workflowMode.value) {
        photoImport.setWorkflowMode(next);
      }
    },
    reloadEditPhotos: () => photoImport.loadPersonPhotos(rows.value.filter((row) => row.hasFoto)),
    decoupleAll: () => confirmDecoupleAll(ui),
    unassignAll: () => confirmUnassignAll(ui),
    reset: () => resetWithConfirm(ui, photoImport),
    save: async (targetSize): Promise<void> => {
      const result = await photoImport.saveAll(targetSize);
      if (result) {
        toast.add(view.saveToast(result));
      }
    },
  };
}

interface CommandUi {
  readonly staging: ReturnType<typeof usePhotoStagingStore>;
  readonly confirm: ReturnType<typeof useConfirm>;
}

function confirmDecoupleAll({ staging, confirm }: CommandUi): void {
  confirm.require({
    ...WARNUNG,
    header: 'Alle Fotos entkoppeln',
    message: `Alle ${staging.tiles.length} geladenen Fotos zum Entkoppeln markieren? Erst beim „In Datenbank übertragen“ werden sie tatsächlich gelöscht.`,
    acceptLabel: 'Entkoppeln',
    accept: () => staging.markAllForDeletion(true),
  });
}

function confirmUnassignAll({ staging, confirm }: CommandUi): void {
  confirm.require({
    ...WARNUNG,
    header: 'Alle Zuordnungen aufheben',
    message: `Alle ${staging.assignedCount} Zuordnungen dieser Sitzung aufheben? Gespeicherte Fotos bleiben unberührt.`,
    acceptLabel: 'Aufheben',
    accept: () => staging.unassignAll(),
  });
}

/** Gefragt wird nur, wenn tatsächlich etwas verloren ginge. */
function resetWithConfirm({ staging, confirm }: CommandUi, photoImport: PhotoImport): void {
  const { editedCount, decoupledCount, discardWorkingState } = photoImport;
  if (!view.hasWorkingState(staging.assignedCount, editedCount.value, decoupledCount.value)) {
    discardWorkingState();
    return;
  }
  confirm.require({
    ...WARNUNG,
    header: 'Arbeitsstand zurücksetzen',
    message:
      `${staging.assignedCount} Zuordnung(en) und ${editedCount.value} Bearbeitung(en) verwerfen? ` +
      'Bereits in die Datenbank geschriebene Fotos bleiben davon unberührt.',
    acceptLabel: 'Zurücksetzen',
    accept: () => discardWorkingState(),
  });
}
