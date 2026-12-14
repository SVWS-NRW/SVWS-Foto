import { computed, type ComputedRef } from 'vue';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { PersonPhotoFeedbackService } from '../services/person-photo-feedback.service';
import type { PersonList } from './usePersonList';

/** Abgeleitete Anzeige-Werte der Personenliste. */
export interface PersonListView {
  /** Tabelle im Ladezustand: Liste lädt oder Fotostatus wird nachgeladen. */
  readonly isTableLoading: ComputedRef<boolean>;
  /** Bezeichnung des Personenkreises für die Zählzeile. */
  readonly personNoun: ComputedRef<string>;
}

const feedback = new PersonPhotoFeedbackService();

/**
 * Leitet die Anzeige-Werte der Personenliste ab.
 *
 * @param personList - die Liste des aktiven Personenkreises
 */
export function usePersonListView(
  personList: Pick<PersonList, 'isLoading' | 'photoProgress'>
): PersonListView {
  const mode = usePersonModeStore();
  return {
    isTableLoading: computed(() => personList.isLoading.value || personList.photoProgress.value < 1),
    personNoun: computed(() => feedback.personNoun(mode.isTeacherMode)),
  };
}
