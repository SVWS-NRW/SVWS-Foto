import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useSessionStore } from './session.store';
import { usePersonModeStore } from './person-mode.store';
import { usePhotoStagingStore } from './photo-staging.store';
import { useStudentListStore } from './student-list.store';
import { useTeacherListStore } from './teacher-list.store';
import { useSchoolYearStore } from './school-year.store';
import type { LoginCredentials, SessionAuthenticator } from '@/shared/types/login.types';

const credentials: LoginCredentials = {
  baseUrl: 'https://svws.test',
  schema: 'gymabc',
  username: 'lehrer',
  password: 'geheim',
  trustSelfSigned: false,
};

/** Anmeldedienst-Attrappe mit frei wählbaren Rechten je Personenkreis. */
function fakeAuth(schueler: boolean, lehrer: boolean): SessionAuthenticator {
  return {
    login: vi.fn().mockResolvedValue({
      benutzer: { id: 1, anzeigename: 'Test', istAdmin: false, kompetenzen: [] },
      canEditFotos: { schueler, lehrer },
    }),
    logout: vi.fn(),
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('useSessionStore', () => {
  it('hält die Schreibrechte beider Personenkreise', async () => {
    const session = useSessionStore();

    await session.login(credentials, fakeAuth(true, false));

    expect(session.canEdit('schueler')).toBe(true);
    expect(session.canEdit('lehrer')).toBe(false);
  });

  it('beantwortet canEditFotos für den aktiven Modus', async () => {
    const session = useSessionStore();
    const mode = usePersonModeStore();
    await session.login(credentials, fakeAuth(true, false));

    expect(session.canEditFotos).toBe(true);

    mode.setModus('lehrer');

    expect(session.canEditFotos).toBe(false);
  });

  it('meldet, ob überhaupt irgendwo geschrieben werden darf', async () => {
    const session = useSessionStore();

    await session.login(credentials, fakeAuth(false, false));

    expect(session.canEditAnywhere).toBe(false);
  });

  it('erkennt ein alleiniges Lehrerrecht als ausreichend für die Anmeldung', async () => {
    const session = useSessionStore();

    await session.login(credentials, fakeAuth(false, true));

    expect(session.canEditAnywhere).toBe(true);
  });

  it('leert die Rechte beim Abmelden', async () => {
    const session = useSessionStore();
    await session.login(credentials, fakeAuth(true, true));

    session.logout(fakeAuth(true, true));

    expect(session.isAuthenticated).toBe(false);
    expect(session.canEditAnywhere).toBe(false);
  });
});

describe('useSessionStore.logout — Arbeitsstand', () => {
  it('verwirft Kacheln mit Zuordnung und Löschmarkierung', async () => {
    const session = useSessionStore();
    const staging = usePhotoStagingStore();
    await session.login(credentials, fakeAuth(true, true));
    staging.setTiles([
      {
        id: 'x',
        fileName: 'x',
        fileNameWithoutExtension: 'x',
        previewUrl: 'blob:x',
        displayName: 'x',
        status: 'assigned',
        assignedPersonId: 42,
        isEdited: false,
        markedForDeletion: true,
      },
    ]);

    session.logout(fakeAuth(true, true));

    expect(staging.tiles).toEqual([]);
    expect(staging.decoupledPersonIds.size).toBe(0);
  });

  it('leert Schüler- und Lehrerliste, Schuljahr und Personenkreis', async () => {
    const session = useSessionStore();
    await session.login(credentials, fakeAuth(true, true));
    useStudentListStore().students = [{ id: 7 } as never];
    useTeacherListStore().lehrer = [{ id: 1 } as never];
    useSchoolYearStore().idAktiverAbschnitt = 3;
    usePersonModeStore().setModus('lehrer');
    usePersonModeStore().markTeacherListLoaded();

    session.logout(fakeAuth(true, true));

    expect(useStudentListStore().students).toEqual([]);
    expect(useTeacherListStore().lehrer).toEqual([]);
    expect(useSchoolYearStore().idAktiverAbschnitt).toBeNull();
    expect(usePersonModeStore().modus).toBe('schueler');
    expect(usePersonModeStore().teacherListLoaded).toBe(false);
  });
});
