import { describe, it, expect, vi } from 'vitest';
import { withSetup } from '@/shared/testing/with-setup';
import { usePersonList } from './usePersonList';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import { useStudentListStore } from '@/stores/student-list.store';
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

function lehrerApi(lehrer: LehrerListeEintrag[] = [lehrkraft(1)]): LehrerApiService {
  return {
    getLehrerListe: vi.fn().mockResolvedValue({ lehrer, personIdsWithPhoto: [] }),
  } as unknown as LehrerApiService;
}

function setup(api: LehrerApiService = lehrerApi()) {
  return withSetup(() => {
    const mode = usePersonModeStore();
    const teacherStore = useTeacherListStore();
    const studentStore = useStudentListStore();
    const liste = usePersonList({ lehrerApi: api });
    return { mode, teacherStore, studentStore, liste };
  });
}

describe('usePersonList', () => {
  it('zeigt im Lehrermodus die Lehrerzeilen', async () => {
    const { result, app } = setup();
    result.mode.setModus('lehrer');

    await result.liste.load();

    expect(result.liste.rows.value.map((zeile) => zeile.merkmal)).toEqual(['K1']);
    app.unmount();
  });

  it('lädt die Lehrerliste nur beim ersten Wechsel', async () => {
    const api = lehrerApi();
    const { result, app } = setup(api);
    result.mode.setModus('lehrer');

    await result.liste.ensureLoaded();
    await result.liste.ensureLoaded();

    expect(api.getLehrerListe).toHaveBeenCalledTimes(1);
    expect(result.mode.teacherListLoaded).toBe(true);
    app.unmount();
  });

  it('meldet einen Fehlschlag als Meldung und reicht ihn weiter', async () => {
    const broken = {
      getLehrerListe: vi.fn().mockRejectedValue(new Error('kaputt')),
    } as unknown as LehrerApiService;
    const { result, app } = setup(broken);
    result.mode.setModus('lehrer');

    await expect(result.liste.load()).rejects.toThrow();
    expect(result.liste.errorMessage.value).not.toBeNull();
    app.unmount();
  });

  it('kennt im Lehrermodus keine Eingrenzungssperre', () => {
    const { result, app } = setup();
    result.mode.setModus('lehrer');

    expect(result.liste.hasActiveFilter.value).toBe(true);
    app.unmount();
  });

  it('behält im Schülermodus die Sperre bis zur Eingrenzung', () => {
    const { result, app } = setup();

    expect(result.liste.hasActiveFilter.value).toBe(false);
    app.unmount();
  });

  it('gibt die Person des aktiven Modus zur Kennung heraus', async () => {
    const { result, app } = setup();
    result.mode.setModus('lehrer');
    await result.liste.load();

    expect(result.liste.findPerson(1)?.nachname).toBe('N1');
    expect(result.liste.findPerson(99)).toBeNull();
    app.unmount();
  });
});
