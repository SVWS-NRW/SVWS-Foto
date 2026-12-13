import { computed, ref, type ComputedRef, type Ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { PersonPhotoFeedbackService } from '../services/person-photo-feedback.service';
import { PersonRowStatusService } from '../services/person-row-status.service';
import type { PersonRowViewModel } from '../types/person-list.types';
import { usePersonPhotoRemoval, type PersonPhotoRemoval } from './usePersonPhotoRemoval';

/** Rückfrage und Ablauf des Löschens gespeicherter Fotos. */
export interface PersonPhotoDeletion {
  /** Ist die Sicherheitsabfrage offen? */
  readonly visible: Ref<boolean>;
  /** Die Personen, deren Fotos gelöscht werden sollen. */
  readonly ids: Ref<number[]>;
  /** Name für die Rückfrage, wenn es um genau eine Person geht. */
  readonly name: Ref<string | null>;
  /** IDs der sichtbaren Zeilen mit gespeichertem Foto. */
  readonly idsWithFoto: ComputedRef<number[]>;
  /** Tooltip von „Fotos der Filterung löschen…". */
  readonly deleteFilteredTitle: ComputedRef<string>;
  readonly isRunning: PersonPhotoRemoval['isRunning'];
  readonly progress: PersonPhotoRemoval['progress'];
  /** Fragt für eine einzelne Person nach. */
  askOne(idPerson: number): void;
  /** Fragt für alle gefilterten Personen mit Foto nach. */
  askFiltered(): void;
  /** Löscht nach der Bestätigung und meldet das Ergebnis als Toast. */
  confirm(): Promise<void>;
}

const feedback = new PersonPhotoFeedbackService();
const status = new PersonRowStatusService();

/**
 * Löschen gespeicherter Fotos — einzeln oder für die aktuelle Filterung.
 *
 * Das Löschen ist endgültig; die Rückfrage (`DeletePhotosDialog`) gehört
 * deshalb zwingend davor. Ein Abbruch nennt, wie viele Fotos schon weg sind.
 *
 * @param rows - die sichtbaren Zeilen der Liste
 */
export function usePersonPhotoDeletion(rows: Ref<readonly PersonRowViewModel[]>): PersonPhotoDeletion {
  const removal = usePersonPhotoRemoval();
  const toast = useToast();
  const visible = ref(false);
  const ids = ref<number[]>([]);
  const name = ref<string | null>(null);
  const idsWithFoto = computed(() => status.idsWithFoto(rows.value));

  function ask(targetIds: number[], targetName: string | null): void {
    ids.value = targetIds;
    name.value = targetName;
    visible.value = true;
  }

  return {
    visible,
    ids,
    name,
    idsWithFoto,
    deleteFilteredTitle: computed(() => feedback.deleteFilteredTitle(idsWithFoto.value.length)),
    isRunning: removal.isRunning,
    progress: removal.progress,
    askOne: (idPerson): void =>
      ask([idPerson], feedback.deletionName(rows.value.find((row) => row.id === idPerson))),
    askFiltered: (): void => ask(idsWithFoto.value, null),
    confirm: async (): Promise<void> => {
      const result = await removal.remove(ids.value);
      visible.value = false;
      toast.add(feedback.deletion(result));
    },
  };
}
