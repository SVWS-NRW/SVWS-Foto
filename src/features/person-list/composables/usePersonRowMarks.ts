import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import {
  PersonRowStatusService,
  type AssignmentMarkView,
  type FotoIconView,
} from '../services/person-row-status.service';
import type { PersonRowViewModel } from '../types/person-list.types';

/** Was die Spalten „Zuord.“ und „Foto“ je Zeile zeigen. */
export interface PersonRowMarks {
  /** Zuordnungsmarke der Zeile — `null` ohne Zuordnung. */
  assignmentMark(idPerson: number): AssignmentMarkView | null;
  /** Ampel der Fotospalte. */
  fotoIcon(row: PersonRowViewModel): FotoIconView;
}

const status = new PersonRowStatusService();

/**
 * Verbindet die Zeilen der Personenliste mit den Zuordnungen und Entkopplungen
 * dieser Sitzung; die Darstellung entscheidet der {@link PersonRowStatusService}.
 */
export function usePersonRowMarks(): PersonRowMarks {
  const staging = usePhotoStagingStore();
  return {
    assignmentMark: (idPerson): AssignmentMarkView | null =>
      status.assignmentMark(
        staging.assignedPersonIds.has(idPerson),
        staging.decoupledPersonIds.has(idPerson)
      ),
    fotoIcon: (row): FotoIconView => status.fotoIcon(row.hasFoto, staging.decoupledPersonIds.has(row.id)),
  };
}
