import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useTeacherList } from './useTeacherList';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import type { LehrerApiService } from '@/shared/api/lehrer-api.service';

function api(): LehrerApiService {
  return {
    getLehrerListe: vi.fn().mockResolvedValue({ lehrer: [], personIdsWithPhoto: [] }),
  } as unknown as LehrerApiService;
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('useTeacherList', () => {
  it('lädt den Bestand und vermerkt das im Modus-Store', async () => {
    const lehrerApi = api();

    await useTeacherList(lehrerApi).load();

    expect(lehrerApi.getLehrerListe).toHaveBeenCalledTimes(1);
    expect(usePersonModeStore().teacherListLoaded).toBe(true);
  });

  it('lädt beim zweiten ensureLoaded nicht erneut', async () => {
    const lehrerApi = api();
    const liste = useTeacherList(lehrerApi);

    await liste.ensureLoaded();
    await liste.ensureLoaded();

    expect(lehrerApi.getLehrerListe).toHaveBeenCalledTimes(1);
  });

  it('übersetzt einen Fehlschlag in eine Meldung und reicht ihn weiter', async () => {
    const broken = {
      getLehrerListe: vi.fn().mockRejectedValue(new Error('kaputt')),
    } as unknown as LehrerApiService;
    const liste = useTeacherList(broken);

    await expect(liste.load()).rejects.toThrow();
    expect(liste.errorMessage.value).not.toBeNull();
    // Ein Fehlschlag darf nicht als "geladen" gelten - sonst bliebe die Liste
    // für den Rest der Sitzung leer.
    expect(usePersonModeStore().teacherListLoaded).toBe(false);
  });

  it('spiegelt das Ladekennzeichen des Stores', () => {
    const liste = useTeacherList(api());
    useTeacherListStore().isLoading = true;

    expect(liste.isLoading.value).toBe(true);
  });
});
