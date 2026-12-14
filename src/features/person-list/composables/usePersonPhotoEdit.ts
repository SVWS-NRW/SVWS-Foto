import { ref, shallowRef, type Ref, type ShallowRef } from 'vue';
import { personApi } from '@/shared/api/person-api.provider';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import { ApiErrorMessageService } from '@/shared/api/http/api-error-message.service';
import { ImageError } from '@/shared/services/image-error.service';
import { base64ToBlob } from '@/shared/utils/base64';
import { usePersonListStore } from '@/stores/person-list.facade';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';

/** Zustand des Editors für ein gespeichertes Foto. */
interface EditState {
  readonly isVisible: Ref<boolean>;
  readonly isBusy: Ref<boolean>;
  readonly errorMessage: Ref<string | null>;
  readonly idSchueler: Ref<number | null>;
  /** Das geladene Original — Quelle jeder Bearbeitung, wird nie ersetzt. */
  readonly blob: ShallowRef<Blob | null>;
}

/** Rückgabe von {@link usePersonPhotoEdit}. */
export interface PersonPhotoEdit extends EditState {
  /** Holt das gespeicherte Foto und öffnet den Editor. */
  open(id: number): Promise<void>;
  /**
   * Rendert die Bearbeitung auf die Zielgröße und schreibt sie für **diesen
   * einen** Schüler zurück.
   *
   * @returns `true`, wenn gespeichert wurde
   */
  save(edit: PhotoEdit, targetSize: number): Promise<boolean>;
  /** Schließt den Editor und gibt das geladene Original frei. */
  close(): void;
}

/**
 * Bearbeitet das **bereits gespeicherte** Foto eines einzelnen Schülers direkt
 * aus der Schülerliste heraus.
 *
 * Der Weg über den Bearbeiten-Modus (filtern → „Fotos laden“ → Kachel →
 * Kontextmenü) lohnt sich für einen einzelnen Schüler nicht. Hier wird das Foto
 * gezielt geholt, im gewohnten Editor bearbeitet und einzeln zurückgeschrieben
 * (`PATCH /schueler/{id}/stammdaten`) — dieselbe Render-Pipeline wie überall,
 * nur ohne Kachel und ohne Stapel.
 *
 * @param api - Schüler-Endpunkte
 * @param render - zentrale Render-Pipeline
 */
export function usePersonPhotoEdit(
  api: PersonFotoApi = personApi,
  render: ImageRenderService = new ImageRenderService()
): PersonPhotoEdit {
  const state: EditState = {
    isVisible: ref(false),
    isBusy: ref(false),
    errorMessage: ref<string | null>(null),
    idSchueler: ref<number | null>(null),
    blob: shallowRef<Blob | null>(null),
  };
  /** Laufende Nummer des jüngsten Ladevorgangs; ältere Antworten gelten als überholt. */
  const generation = { current: 0 };

  function close(): void {
    generation.current += 1;
    state.isVisible.value = false;
    state.idSchueler.value = null;
    state.blob.value = null;
  }

  return {
    ...state,
    open: (id) => openStored(api, state, generation, id),
    save: (edit, targetSize) =>
      saveStored(api, render, state, { edit, targetSize }, (id) => {
        // Setzt zugleich die Fotoversion hoch — die Vorschau lädt daraufhin neu.
        // Der Store des aktiven Personenkreises wird erst hier bestimmt.
        usePersonListStore().markHasFoto(id);
        close();
      }),
    close,
  };
}

async function openStored(
  api: PersonFotoApi,
  state: EditState,
  generation: { current: number },
  id: number
): Promise<void> {
  const httpErrors = new ApiErrorMessageService();
  const run = ++generation.current;
  state.errorMessage.value = null;
  state.isBusy.value = true;
  try {
    const foto = await api.getFoto(id);
    if (run !== generation.current) {
      return;
    }
    if (foto === null) {
      state.errorMessage.value = 'Für diesen Schüler ist kein Foto gespeichert.';
      return;
    }
    state.idSchueler.value = id;
    state.blob.value = base64ToBlob(foto);
    state.isVisible.value = true;
  } catch (cause: unknown) {
    if (run === generation.current) {
      state.errorMessage.value = httpErrors.toMessage(cause);
    }
  } finally {
    if (run === generation.current) {
      state.isBusy.value = false;
    }
  }
}

async function saveStored(
  api: PersonFotoApi,
  render: ImageRenderService,
  state: EditState,
  request: { readonly edit: PhotoEdit; readonly targetSize: number },
  onSaved: (id: number) => void
): Promise<boolean> {
  const id = state.idSchueler.value;
  const original = state.blob.value;
  if (id === null || original === null) {
    return false;
  }
  state.isBusy.value = true;
  state.errorMessage.value = null;
  try {
    const foto = await renderFoto(render, original, request.edit, request.targetSize);
    await api.patchFoto({ id, foto });
    onSaved(id);
    return true;
  } catch (cause: unknown) {
    state.errorMessage.value =
      cause instanceof ImageError ? cause.message : new ApiErrorMessageService().toMessage(cause);
    return false;
  } finally {
    state.isBusy.value = false;
  }
}

/** Trennt Render- von Übertragungsfehlern, damit die Meldung stimmt. */
async function renderFoto(
  render: ImageRenderService,
  original: Blob,
  edit: PhotoEdit,
  targetSize: number
): Promise<string> {
  try {
    return await render.renderToBase64(original, edit, targetSize);
  } catch (cause: unknown) {
    const failure = ImageError.from(cause, 'encode');
    console.error('Das bearbeitete Foto konnte nicht erzeugt werden:', failure.cause ?? failure);
    throw failure;
  }
}
