import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePersonListStore } from './person-list.facade';
import { usePersonModeStore } from './person-mode.store';
import { useStudentListStore } from './student-list.store';
import { useTeacherListStore } from './teacher-list.store';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('usePersonListStore', () => {
  it('zeigt im Schülermodus auf den Schüler-Store', () => {
    expect(usePersonListStore()).toBe(useStudentListStore());
  });

  it('zeigt im Lehrermodus auf den Lehrer-Store', () => {
    usePersonModeStore().setModus('lehrer');

    expect(usePersonListStore()).toBe(useTeacherListStore());
  });

  it('schreibt den Fotostatus in den Store des aktiven Modus', () => {
    // Ohne die Weiche landete ein im Lehrermodus gespeichertes Foto im
    // Schüler-Store - die Ampel bliebe rot, und ein Schüler bekäme sie grün.
    const mode = usePersonModeStore();
    mode.setModus('lehrer');

    usePersonListStore().markHasFoto(7);

    expect(useTeacherListStore().fotoStatus.has(7)).toBe(true);
    expect(useStudentListStore().fotoStatus.has(7)).toBe(false);
  });
});
