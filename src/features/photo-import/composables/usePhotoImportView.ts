import { computed, type ComputedRef, type Ref } from 'vue';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { personBezeichnung } from '@/shared/utils/person-bezeichnung';
import { PhotoImportViewService } from '../services/photo-import-view.service';
import type { PhotoImport } from './usePhotoImport';

/** Abgeleitete Anzeige-Werte des Foto-Bereichs. */
export interface PhotoImportView {
  readonly isEdit: ComputedRef<boolean>;
  /** Webcam-Ansicht statt Kachelansicht? */
  readonly isWebcam: ComputedRef<boolean>;
  /** Werden gerade Vorschauen erzeugt? */
  readonly showPreview: ComputedRef<boolean>;
  /** Anzahl gefilterter Personen mit gespeichertem Foto (für den Ladehinweis). */
  readonly listWithFoto: ComputedRef<number>;
  /** „Schüler“ bzw. „Lehrkräfte“ — Meldungen benennen den aktiven Kreis. */
  readonly groupPlural: ComputedRef<string>;
}

const view = new PhotoImportViewService();

/**
 * Leitet die Anzeige-Werte aus Import-Zustand und Personenliste ab.
 *
 * @param photoImport - der Foto-Import des Bereichs
 * @param rows - die gefilterten Zeilen der linken Liste
 */
export function usePhotoImportView(
  photoImport: Pick<PhotoImport, 'workflowMode' | 'mode' | 'previewProgress'>,
  rows: Ref<readonly { readonly hasFoto: boolean }[]>
): PhotoImportView {
  const personMode = usePersonModeStore();
  const isEdit = computed(() => photoImport.workflowMode.value === 'edit');
  return {
    isEdit,
    isWebcam: computed(() => view.isWebcamView(isEdit.value, photoImport.mode.value)),
    showPreview: computed(() => photoImport.previewProgress.value < 1),
    listWithFoto: computed(() => view.countWithFoto(rows.value)),
    groupPlural: computed(() => personBezeichnung(personMode.modus).plural),
  };
}
