import type { Ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { useSessionStore } from '@/stores/session.store';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';
import { PersonPhotoFeedbackService } from '../services/person-photo-feedback.service';
import type { PersonRowViewModel } from '../types/person-list.types';
import { usePersonPhotoEdit, type PersonPhotoEdit } from './usePersonPhotoEdit';
import { usePersonPhotoDownload } from './usePersonPhotoDownload';

/** Bearbeiten und Herunterladen des gespeicherten Fotos aus der Liste. */
export interface PersonStoredPhoto {
  /** Der Editor des gespeicherten Fotos. */
  readonly edit: PersonPhotoEdit;
  /** Öffnet den Editor für eine Person (Kontextmenü). */
  open(idPerson: number): void;
  /** Doppelklick auf die Vorschau: wie das Kontextmenü, aber nur mit Schreibrecht. */
  openFromPreview(idPerson: number): void;
  /** Speichert die Bearbeitung aus dem Editor. */
  confirm(edit: PhotoEdit): Promise<void>;
  /** Schreibt das gespeicherte Foto in eine vom Anwender gewählte Datei. */
  download(idPerson: number): Promise<void>;
}

const feedback = new PersonPhotoFeedbackService();

/**
 * Das gespeicherte Foto einer einzelnen Person direkt aus der Liste heraus
 * bearbeiten oder herunterladen.
 *
 * Anders als das Löschen braucht das Herunterladen keine Sicherheitsabfrage —
 * es verändert nichts. Ein Fehlschlag landet als Hinweis in der Meldungsleiste.
 *
 * @param rows - die sichtbaren Zeilen der Liste
 * @param targetSize - Zielgröße beim Speichern (längere Seite in Pixel)
 */
export function usePersonStoredPhoto(
  rows: Ref<readonly PersonRowViewModel[]>,
  targetSize: () => number
): PersonStoredPhoto {
  const session = useSessionStore();
  const edit = usePersonPhotoEdit();
  const photoDownload = usePersonPhotoDownload();
  const toast = useToast();

  return {
    edit,
    open: (idPerson): void => void edit.open(idPerson),
    openFromPreview: (idPerson): void => {
      if (session.canEditFotos) {
        void edit.open(idPerson);
      }
    },
    confirm: async (photoEdit): Promise<void> => {
      await edit.save(photoEdit, targetSize());
    },
    download: async (idPerson): Promise<void> => {
      const row = rows.value.find((entry) => entry.id === idPerson);
      if (row === undefined) {
        return;
      }
      const gespeichert = await photoDownload.download(row);
      const meldung = feedback.download(gespeichert, photoDownload.errorMessage.value, row.nachname);
      if (meldung !== null) {
        toast.add(meldung);
      }
    },
  };
}
