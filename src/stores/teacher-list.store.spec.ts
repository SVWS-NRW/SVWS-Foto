import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useTeacherListStore } from './teacher-list.store';
import type { LehrerApiService } from '@/shared/api/lehrer-api.service';
import type { LehrerListeEintrag } from '@/shared/types/domain.types';

function lehrkraft(id: number): LehrerListeEintrag {
  return {
    id,
    kuerzel: `K${id}`,
    nachname: `N${id}`,
    vorname: `V${id}`,
    geschlecht: 'x',
    geburtsdatum: null,
    personalTyp: 'LEHRER',
    istSichtbar: true,
    istAktiv: true,
  };
}

function api(lehrer: LehrerListeEintrag[], personIdsWithPhoto: number[] = []): LehrerApiService {
  return {
    getLehrerListe: vi.fn().mockResolvedValue({ lehrer, personIdsWithPhoto }),
  } as unknown as LehrerApiService;
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('useTeacherListStore', () => {
  it('lädt Lehrkräfte und Fotostatus in einem Zug', async () => {
    // Der Fotostatus fällt beim selben Abruf an - deshalb ist er nach dem
    // Laden für JEDE Zeile bekannt, nicht nur für die gesehenen.
    const store = useTeacherListStore();

    await store.load(api([lehrkraft(1), lehrkraft(2)], [2]));

    expect(store.lehrer).toHaveLength(2);
    expect(store.fotoStatus.has(2)).toBe(true);
    expect(store.fotoStatus.has(1)).toBe(false);
    expect(store.isLoading).toBe(false);
  });

  it('setzt das Ladekennzeichen auch nach einem Fehlschlag zurück', async () => {
    const store = useTeacherListStore();
    const broken = {
      getLehrerListe: vi.fn().mockRejectedValue(new Error('403')),
    } as unknown as LehrerApiService;

    await expect(store.load(broken)).rejects.toThrow('403');
    expect(store.isLoading).toBe(false);
  });

  it('vermerkt ein neu gespeichertes Foto und zählt die Fotoversion hoch', async () => {
    const store = useTeacherListStore();
    await store.load(api([lehrkraft(1)]));
    const vorher = store.fotoVersion;

    store.markHasFoto(1);

    expect(store.fotoStatus.has(1)).toBe(true);
    expect(store.fotoVersion).toBe(vorher + 1);
  });

  it('vermerkt ein gelöschtes Foto', async () => {
    const store = useTeacherListStore();
    await store.load(api([lehrkraft(1)], [1]));

    store.markHasNoFoto(1);

    expect(store.fotoStatus.has(1)).toBe(false);
  });

  it('hält den Filter, damit beide Bereiche denselben sehen', () => {
    const store = useTeacherListStore();

    store.setFilter({ ...store.filter, suchtext: 'mue' });

    expect(store.filter.suchtext).toBe('mue');
  });
});
