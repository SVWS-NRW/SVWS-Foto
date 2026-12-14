import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { effectScope } from 'vue';
import { useWebcamCapture } from './useWebcamCapture';
import { useWebcamSaving } from './useWebcamSaving';
import { useStudentListStore } from '@/stores/student-list.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import type { WebcamService } from '../services/webcam.service';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import type { LehrerListeEintrag, SchuelerListeEintrag } from '@/shared/types/domain.types';

const toast = vi.hoisted(() => ({ add: vi.fn() }));
vi.mock('primevue/usetoast', () => ({ useToast: (): typeof toast => toast }));

/** Aufnahme und Zuordnung wie im Panel: dieselbe Aufnahme, ein Standbild liegt vor. */
function start(): { save: () => Promise<void>; patchFoto: ReturnType<typeof vi.fn> } {
  const webcam = {
    start: vi.fn(),
    stop: vi.fn(),
    listDevices: vi.fn(),
    capture: vi.fn().mockReturnValue('QUJD'),
  } as unknown as WebcamService;
  const patchFoto = vi.fn().mockResolvedValue(undefined);
  const scope = effectScope();
  const saving = scope.run(() => {
    const capture = useWebcamCapture(webcam, { patchFoto } as unknown as PersonFotoApi);
    capture.capture({} as HTMLVideoElement);
    return useWebcamSaving(capture);
  });
  if (saving === undefined) {
    throw new Error('Setup fehlgeschlagen');
  }
  return { save: saving.save, patchFoto };
}

describe('useWebcamSaving', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    toast.add.mockClear();
  });

  it('vermerkt das Foto genau einmal und nennt den Schüler', async () => {
    const schueler = useStudentListStore();
    schueler.students = [{ id: 7, nachname: 'Beurlaubt', vorname: 'Bea' } as SchuelerListeEintrag];
    usePhotoStagingStore().selectedPersonId = 7;
    const markHasFoto = vi.spyOn(schueler, 'markHasFoto');
    const { save } = start();

    await save();

    expect(markHasFoto).toHaveBeenCalledTimes(1);
    expect(schueler.fotoVersion).toBe(1);
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Beurlaubt, Bea' }));
  });

  it('schreibt im Lehrermodus in den Lehrer-Store und nennt die Lehrkraft', async () => {
    usePersonModeStore().setModus('lehrer');
    const lehrer = useTeacherListStore();
    lehrer.lehrer = [{ id: 7, nachname: 'Kreide', vorname: 'Karl' } as LehrerListeEintrag];
    const schueler = useStudentListStore();
    schueler.students = [{ id: 7, nachname: 'Beurlaubt', vorname: 'Bea' } as SchuelerListeEintrag];
    usePhotoStagingStore().selectedPersonId = 7;
    const { save, patchFoto } = start();

    await save();

    expect(patchFoto).toHaveBeenCalledWith({ id: 7, foto: 'QUJD' });
    expect(lehrer.personIdsWithPhoto).toEqual([7]);
    expect(lehrer.fotoVersion).toBe(1);
    expect(schueler.personIdsWithPhoto).toEqual([]);
    expect(schueler.fotoVersion).toBe(0);
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Kreide, Karl' }));
  });
});
