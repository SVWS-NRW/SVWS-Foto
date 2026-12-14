import { describe, it, expect, vi } from 'vitest';
import { withSetup } from '@/shared/testing/with-setup';
import { usePersonMode } from './usePersonMode';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useSessionStore } from '@/stores/session.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';

/**
 * Die Kachelform wird aus dem Store abgeleitet statt aus `photo-import`
 * importiert: Ein Verweis von `person-list` auf `photo-import` wäre ein
 * Feature-Zyklus — auch aus einer Testdatei heraus, denn der Zyklen-Check der
 * Grundregeln sieht alle Dateien.
 */
type Kachel = Parameters<ReturnType<typeof usePhotoStagingStore>['setTiles']>[0][number];

function tile(id: string, assignedPersonId: number | null = null): Kachel {
  return {
    id,
    fileName: id,
    fileNameWithoutExtension: id,
    previewUrl: 'blob:x',
    displayName: id,
    status: assignedPersonId === null ? 'unassigned' : 'assigned',
    assignedPersonId,
    isEdited: false,
  };
}

function setup(rechte = { schueler: true, lehrer: true }) {
  return withSetup(() => {
    const session = useSessionStore();
    session.rechte = { ...rechte };
    const mode = usePersonModeStore();
    const staging = usePhotoStagingStore();
    const teacherStore = useTeacherListStore();
    vi.spyOn(teacherStore, 'load').mockResolvedValue(undefined);
    return { session, mode, staging, teacherStore, personMode: usePersonMode() };
  });
}

describe('usePersonMode', () => {
  it('bietet beide Personenkreise an', () => {
    const { result, app } = setup();

    expect(result.personMode.optionen.value.map((entry) => entry.value)).toEqual(['schueler', 'lehrer']);
    app.unmount();
  });

  it('sperrt den Kreis, für den das Änderungsrecht fehlt — mit Begründung', () => {
    const { result, app } = setup({ schueler: true, lehrer: false });

    const lehrer = result.personMode.optionen.value.find((entry) => entry.value === 'lehrer');

    expect(lehrer?.disabled).toBe(true);
    expect(lehrer?.grund).toContain('LEHRERDATEN_AENDERN');
    app.unmount();
  });

  it('wechselt den Modus und lädt den Bestand nach', async () => {
    const { result, app } = setup();

    await result.personMode.switchMode('lehrer');

    expect(result.mode.modus).toBe('lehrer');
    expect(result.teacherStore.load).toHaveBeenCalled();
    app.unmount();
  });

  it('wechselt nicht in einen gesperrten Kreis', async () => {
    const { result, app } = setup({ schueler: true, lehrer: false });

    await result.personMode.switchMode('lehrer');

    expect(result.mode.modus).toBe('schueler');
    app.unmount();
  });

  it('meldet offene Zuordnungen, damit der Wechsel nachfragen kann', () => {
    const { result, app } = setup();
    result.staging.setTiles([tile('a.jpg', 1)]);

    expect(result.personMode.hasOpenAssignments.value).toBe(true);
    app.unmount();
  });

  it('verwirft die Auswahl beim Wechsel', async () => {
    const { result, app } = setup();
    result.staging.setTiles([tile('a.jpg', 1)]);
    result.staging.selectPerson(1);

    await result.personMode.switchMode('lehrer');

    expect(result.staging.selectedPersonId).toBeNull();
    app.unmount();
  });

  it('tut beim Wechsel in den bereits aktiven Kreis nichts', async () => {
    const { result, app } = setup();

    await result.personMode.switchMode('schueler');

    expect(result.teacherStore.load).not.toHaveBeenCalled();
    app.unmount();
  });
});
