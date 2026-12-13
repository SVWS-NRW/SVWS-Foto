import { useSessionStore } from '@/stores/session.store';
import { useSchoolYearStore } from '@/stores/school-year.store';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useStudentList } from '@/features/person-list/composables/useStudentList';
import { useTeacherList } from '@/features/person-list/composables/useTeacherList';

/** Rückgabe von {@link useWorkspaceStart}: lädt den Arbeitsbereich nach der Anmeldung. */
export type StartWorkspace = () => Promise<void>;

/**
 * Wählt nach der Anmeldung den Personenkreis und lädt die Schuljahresabschnitte
 * sowie dessen Bestand.
 *
 * Begonnen wird in dem Personenkreis, den der Benutzer auch bearbeiten darf.
 * Wer nur Lehrerrechte hat, darf die Schülerliste womöglich nicht einmal
 * lesen — sie zu laden würde die Anmeldung scheitern lassen.
 *
 * @returns die Ladeaktion; sie wirft, wenn ein Schritt scheitert
 */
export function useWorkspaceStart(): StartWorkspace {
  const session = useSessionStore();
  const schoolYear = useSchoolYearStore();
  const personMode = usePersonModeStore();
  const studentList = useStudentList();
  const teacherList = useTeacherList();

  return async () => {
    personMode.setModus(session.canEdit('schueler') ? 'schueler' : 'lehrer');
    await schoolYear.load();
    if (personMode.isTeacherMode) {
      await teacherList.load();
      return;
    }
    await studentList.loadWorkspace();
  };
}
