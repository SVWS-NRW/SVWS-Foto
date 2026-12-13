import { computed, nextTick, watch, type ComputedRef } from 'vue';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { scrollIntoViewIfNeeded } from '@/shared/utils/scroll-into-view';
import type { PersonEintrag } from '@/shared/types/domain.types';
import { PersonRowStatusService } from '../services/person-row-status.service';
import type { PersonRowViewModel } from '../types/person-list.types';
import type { PersonList } from './usePersonList';

/** Rückgabe von {@link usePersonSelection}. */
export interface PersonSelection {
  /** Aktuell markierte Person (für die beiden Foto-Vorschauen). */
  readonly selectedPerson: ComputedRef<PersonEintrag | null>;
  /** Das in dieser Sitzung neu zugeordnete Foto der markierten Person. */
  readonly newPhotoUrl: ComputedRef<string | null>;
  /** Markierte Zeile (für die Hervorhebung) aus dem geteilten Auswahlzustand. */
  readonly selectedRow: ComputedRef<PersonRowViewModel | null>;
  /** CSS-Klasse einer Zeile — hebt die gerade bestätigte Verknüpfung hervor. */
  rowClass(row: PersonRowViewModel): string | undefined;
  /** Übernimmt die Tabellenauswahl in den geteilten Auswahlzustand. */
  select(row: PersonRowViewModel | null): void;
}

const status = new PersonRowStatusService();

/**
 * Die Markierung einer Person in der Liste, geteilt mit dem Foto-Bereich.
 *
 * Wird eine **Kachel** geklickt und ist die zugehörige Zeile nicht sichtbar,
 * scrollt die Tabelle zu ihr. Beim Klick auf die Zeile selbst passiert nichts
 * (sie ist ja bereits sichtbar).
 *
 * @param personList - die Liste des aktiven Personenkreises
 */
export function usePersonSelection(personList: Pick<PersonList, 'rows' | 'findPerson'>): PersonSelection {
  const staging = usePhotoStagingStore();
  watch(
    () => staging.focusTick,
    async () => {
      const id = staging.focusPersonId;
      if (id === null || staging.focusOrigin !== 'tile') {
        return;
      }
      await nextTick();
      scrollIntoViewIfNeeded(document.querySelector(`[data-person-id="${id}"]`)?.closest('tr'));
    }
  );
  return {
    selectedPerson: computed(() => personList.findPerson(staging.selectedPersonId)),
    newPhotoUrl: computed(() =>
      staging.selectedPersonId === null
        ? null
        : (staging.tileForPerson(staging.selectedPersonId)?.previewUrl ?? null)
    ),
    selectedRow: computed(
      () => personList.rows.value.find((row) => row.id === staging.selectedPersonId) ?? null
    ),
    rowClass: (row): string | undefined => status.rowClass(row.id, staging.pulsePersonId),
    select: (row): void => {
      staging.selectPerson(row?.id ?? null);
      // Einfachklick auf eine zugeordnete Zeile: Verknüpfung pulsieren lassen.
      if (row !== null && staging.assignedPersonIds.has(row.id)) {
        staging.focusLink(row.id, 'row');
      }
    },
  };
}
