import { watch } from 'vue';
import { useToast } from 'primevue/usetoast';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { usePersonListStore } from '@/stores/person-list.facade';
import type { PersonEintrag } from '@/shared/types/domain.types';
import type { StillCapture } from './useStillCapture';

/** Rückgabe von {@link useWebcamSaving}. */
export interface WebcamSaving {
  /** Speichert das Standbild für die links gewählte Zeile — oder meldet, dass keine gewählt ist. */
  save(): Promise<void>;
}

/**
 * Ordnet das Standbild einer Person des aktiven Personenkreises zu und meldet den Ausgang als Toast —
 * entweder über „Speichern“ für die gewählte Zeile oder per Ablegen auf einer
 * Zeile (die Liste stellt den Wunsch über den Staging-Store, hier wird
 * gespeichert).
 *
 * @param still - das aufgenommene Standbild
 */
export function useWebcamSaving(still: Pick<StillCapture, 'saveTo' | 'capturedPreview'>): WebcamSaving {
  const staging = usePhotoStagingStore();
  const toast = useToast();

  /**
   * Speichert das Standbild für eine Person und meldet den Ausgang. Den
   * Fotostatus vermerkt `saveTo` — hier nur der Toast.
   */
  async function saveFor(idSchueler: number): Promise<void> {
    const name = findActivePerson(idSchueler);
    if (await still.saveTo(idSchueler)) {
      toast.add({
        severity: 'success',
        summary: 'Foto gespeichert',
        detail: name === undefined ? undefined : `${name.nachname}, ${name.vorname}`,
        life: 3000,
      });
    }
  }

  watchDropRequests(still, saveFor);

  return {
    async save(): Promise<void> {
      const idSchueler = staging.selectedPersonId;
      if (idSchueler === null) {
        toast.add({
          severity: 'warn',
          summary: 'Kein Schüler gewählt',
          detail: 'Zeile links anklicken — oder die Aufnahme auf die Zeile ziehen.',
          life: 4000,
        });
        return;
      }
      await saveFor(idSchueler);
    },
  };
}

/** Ablegen auf einer Zeile: die Liste stellt den Wunsch, hier wird gespeichert. */
function watchDropRequests(
  still: Pick<StillCapture, 'capturedPreview'>,
  saveFor: (idSchueler: number) => Promise<void>
): void {
  const staging = usePhotoStagingStore();
  const toast = useToast();
  watch(
    () => staging.webcamTargetId,
    async (idSchueler) => {
      if (idSchueler === null) {
        return;
      }
      staging.clearWebcamRequest();
      if (still.capturedPreview.value === null) {
        toast.add({ severity: 'warn', summary: 'Erst aufnehmen, dann zuordnen', life: 3000 });
        return;
      }
      await saveFor(idSchueler);
    }
  );
}

/** Sucht die Person in der Liste des aktiven Personenkreises (für den Namen im Toast). */
function findActivePerson(id: number): PersonEintrag | undefined {
  return usePersonListStore().persons.find((entry) => entry.id === id);
}
