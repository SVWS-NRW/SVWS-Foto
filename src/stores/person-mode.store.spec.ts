import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePersonModeStore } from './person-mode.store';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('usePersonModeStore', () => {
  it('beginnt im Schülermodus', () => {
    const store = usePersonModeStore();

    expect(store.modus).toBe('schueler');
    expect(store.isTeacherMode).toBe(false);
  });

  it('wechselt den Personenkreis', () => {
    const store = usePersonModeStore();

    store.setModus('lehrer');

    expect(store.modus).toBe('lehrer');
    expect(store.isTeacherMode).toBe(true);
  });

  it('merkt sich, ob die Lehrerliste schon geladen wurde', () => {
    // Der Bestand wird beim ersten Wechsel geholt und danach behalten - ohne
    // diese Merkung lädt jeder Hin- und Herwechsel das Kollegium erneut.
    const store = usePersonModeStore();

    expect(store.teacherListLoaded).toBe(false);
    store.markTeacherListLoaded();

    expect(store.teacherListLoaded).toBe(true);
  });
});
