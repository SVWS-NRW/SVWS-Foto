import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useSessionStore } from './session.store';
import { usePersonModeStore } from './person-mode.store';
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
