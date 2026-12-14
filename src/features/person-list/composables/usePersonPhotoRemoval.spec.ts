import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePersonPhotoRemoval } from './usePersonPhotoRemoval';
import { useStudentListStore } from '@/stores/student-list.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { BATCH_CHUNK_SIZE } from '@/shared/api/schueler-api.service';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';
import { SvwsApiError } from '@/shared/api/http/svws-api-error';

function start(patchFotosBatch = vi.fn().mockResolvedValue(undefined)) {
  const api = { patchFotosBatch, chunkSize: BATCH_CHUNK_SIZE } as unknown as PersonFotoApi;
  return { removal: usePersonPhotoRemoval(api), patchFotosBatch };
}

/** IDs 1..anzahl. */
function ids(anzahl: number): number[] {
  return Array.from({ length: anzahl }, (_, index) => index + 1);
}

describe('usePersonPhotoRemoval', () => {
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => vi.restoreAllMocks());

  it('löscht ein einzelnes Foto über foto=null', async () => {
    const { removal, patchFotosBatch } = start();

    const result = await removal.remove([7]);

    expect(patchFotosBatch).toHaveBeenCalledWith([{ id: 7, foto: null }]);
    expect(result).toEqual({ deleted: 1, errorMessage: null });
  });

  it('vermerkt im Lehrermodus die Lehrkräfte als „ohne Foto“ — nicht den Schüler-Store', async () => {
    usePersonModeStore().setModus('lehrer');
    const lehrer = useTeacherListStore();
    lehrer.personIdsWithPhoto = [7, 8];
    const schueler = useStudentListStore();
    schueler.mergeFotoStatus([7, 8], new Set([7, 8]));
    const { removal } = start();

    await removal.remove([7]);

    expect(lehrer.personIdsWithPhoto).toEqual([8]);
    expect(schueler.personIdsWithPhoto).toEqual([7, 8]);
  });

  it('vermerkt die Schüler danach als „ohne Foto“', async () => {
    const store = useStudentListStore();
    store.mergeFotoStatus([7, 8], new Set([7, 8]));
    const { removal } = start();

    await removal.remove([7]);

    expect(store.personIdsWithPhoto).toEqual([8]);
  });

  it('zerlegt große Auswahlen in Blöcke', async () => {
    const { removal, patchFotosBatch } = start();

    await removal.remove(ids(60));

    expect(patchFotosBatch).toHaveBeenCalledTimes(3);
    expect(patchFotosBatch.mock.calls[0]?.[0]).toHaveLength(25);
    expect(patchFotosBatch.mock.calls[2]?.[0]).toHaveLength(10);
  });

  it('meldet den Fortschritt und endet bei 1', async () => {
    const { removal } = start();
    const werte: number[] = [];

    await removal.remove(ids(50), (value) => werte.push(value));

    expect(werte).toEqual([0.5, 1]);
    expect(removal.progress.value).toBe(1);
  });

  it('tut bei leerer Auswahl nichts', async () => {
    const { removal, patchFotosBatch } = start();

    expect(await removal.remove([])).toEqual({ deleted: 0, errorMessage: null });
    expect(patchFotosBatch).not.toHaveBeenCalled();
  });

  it('meldet einen Fehlschlag samt der bis dahin gelöschten Anzahl', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const patch = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new SvwsApiError('PATCH /x', 403, 'verboten'));
    const { removal } = start(patch);

    const result = await removal.remove(ids(50));

    expect(result.deleted).toBe(25);
    expect(result.errorMessage).toContain('Keine Berechtigung');
    expect(removal.isRunning.value).toBe(false);
  });

  it('vermerkt nur bestätigte Blöcke als gelöscht', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const store = useStudentListStore();
    store.mergeFotoStatus(ids(50), new Set(ids(50)));
    const patch = vi.fn().mockRejectedValue(new SvwsApiError('PATCH /x', 500, 'kaputt'));
    const { removal } = start(patch);

    await removal.remove(ids(50));

    // Kein Block bestätigt -> die Ampel darf weiterhin „Foto vorhanden“ zeigen.
    expect(store.personIdsWithPhoto).toHaveLength(50);
  });
});
