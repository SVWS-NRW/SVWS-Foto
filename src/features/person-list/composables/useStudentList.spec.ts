import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useStudentList } from './useStudentList';
import { useSchoolYearStore } from '@/stores/school-year.store';
import { useStudentListStore } from '@/stores/student-list.store';
import type { SchuelerStatusApiService } from '@/shared/api/schueler-status-api.service';
import type { FotoStatusService } from '../services/foto-status.service';

function deps(overrides: Record<string, unknown> = {}) {
  return {
    statusApi: {
      getStatusKatalog: vi.fn().mockResolvedValue([{ id: 2, kuerzel: 'Aktiv', text: 'Aktiv' }]),
    } as unknown as SchuelerStatusApiService,
    fotoStatus: {
      loadPersonIdsWithPhoto: vi.fn().mockResolvedValue(new Set([7])),
    } as unknown as FotoStatusService,
    ...overrides,
  };
}

describe('useStudentList.loadWorkspace', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('lädt Schülerliste (inkl. Kataloge) und Status-Katalog des Abschnitts', async () => {
    const schoolYear = useSchoolYearStore();
    schoolYear.idAktiverAbschnitt = 42;
    const store = useStudentListStore();
    // store.load setzt sonst students + Klassen/Jahrgänge/Kurse aus der Auswahlliste.
    vi.spyOn(store, 'load').mockImplementation(async () => {
      store.students = [
        {
          id: 7,
          nachname: 'A',
          vorname: 'B',
          geschlecht: 'd',
          geburtsdatum: null,
          idKlasse: 1,
          idJahrgang: 1,
          jahrgang: '05',
          status: 2,
          kurse: [],
        },
      ];
      store.setListenKataloge({
        klassen: [{ id: 1, kuerzel: '5a', bezeichnung: '5a' }],
        jahrgaenge: [],
        kurse: [],
      });
    });

    const d = deps();
    const { kataloge, loadWorkspace } = useStudentList(d);
    await loadWorkspace();

    expect(store.load).toHaveBeenCalledWith(42);
    expect(d.statusApi.getStatusKatalog).toHaveBeenCalled();
    expect(kataloge.value.klassen).toHaveLength(1);
    expect(kataloge.value.status).toEqual([{ id: 2, kuerzel: 'Aktiv', text: 'Aktiv' }]);
  });

  it('holt den teuren Fotostatus NICHT mit — der läuft erst für die sichtbaren Zeilen', async () => {
    const schoolYear = useSchoolYearStore();
    schoolYear.idAktiverAbschnitt = 42;
    const store = useStudentListStore();
    vi.spyOn(store, 'load').mockResolvedValue(undefined);

    const d = deps();
    await useStudentList(d).loadWorkspace();

    expect(d.fotoStatus.loadPersonIdsWithPhoto).not.toHaveBeenCalled();
    expect(store.personIdsWithPhoto).toEqual([]);
  });

  it('lädt nichts, wenn kein Abschnitt gewählt ist', async () => {
    const store = useStudentListStore();
    const spy = vi.spyOn(store, 'load');

    const { loadWorkspace } = useStudentList(deps());
    await loadWorkspace();

    expect(spy).not.toHaveBeenCalled();
  });

  it('setzt eine Meldung und wirft weiter, damit der Login blockieren kann', async () => {
    const schoolYear = useSchoolYearStore();
    schoolYear.idAktiverAbschnitt = 42;
    const store = useStudentListStore();
    vi.spyOn(store, 'load').mockRejectedValue(new TypeError('Failed to fetch'));

    const { loadWorkspace, errorMessage } = useStudentList(deps());

    await expect(loadWorkspace()).rejects.toBeInstanceOf(TypeError);
    expect(errorMessage.value).not.toBeNull();
  });

  it('lässt einen Fehler beim Foto-Status das Laden nicht scheitern', async () => {
    const schoolYear = useSchoolYearStore();
    schoolYear.idAktiverAbschnitt = 42;
    const store = useStudentListStore();
    vi.spyOn(store, 'load').mockResolvedValue(undefined);
    const d = deps({
      fotoStatus: {
        loadPersonIdsWithPhoto: vi.fn().mockRejectedValue(new Error('foto')),
      } as unknown as FotoStatusService,
    });

    const { loadWorkspace, errorMessage, photoProgress } = useStudentList(d);
    await loadWorkspace();

    expect(errorMessage.value).toBeNull();
    expect(photoProgress.value).toBe(1);
  });
});

describe('useStudentList.loadFotoStatusFor', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('fragt die übergebenen IDs ab und merkt sich das Ergebnis', async () => {
    const store = useStudentListStore();
    const d = deps();

    await useStudentList(d).loadFotoStatusFor([7, 8]);

    expect(d.fotoStatus.loadPersonIdsWithPhoto).toHaveBeenCalledWith([7, 8], expect.any(Function));
    expect(store.personIdsWithPhoto).toEqual([7]);
    expect(store.idsFotoGeprueft).toEqual([7, 8]);
  });

  it('fragt bereits geprüfte IDs kein zweites Mal ab', async () => {
    const store = useStudentListStore();
    store.mergeFotoStatus([7, 8], new Set([7]));
    const d = deps();

    await useStudentList(d).loadFotoStatusFor([7, 8]);

    expect(d.fotoStatus.loadPersonIdsWithPhoto).not.toHaveBeenCalled();
  });

  it('fragt nur die noch offenen IDs ab', async () => {
    const store = useStudentListStore();
    store.mergeFotoStatus([7], new Set([7]));
    const d = deps();

    await useStudentList(d).loadFotoStatusFor([7, 8, 9]);

    expect(d.fotoStatus.loadPersonIdsWithPhoto).toHaveBeenCalledWith([8, 9], expect.any(Function));
  });

  it('lässt einen Fehlschlag die Liste nicht stören', async () => {
    const d = deps({
      fotoStatus: {
        loadPersonIdsWithPhoto: vi.fn().mockRejectedValue(new Error('kaputt')),
      } as unknown as FotoStatusService,
    });
    const { loadFotoStatusFor, photoProgress } = useStudentList(d);

    await expect(loadFotoStatusFor([7])).resolves.toBeUndefined();
    expect(photoProgress.value).toBe(1);
  });

  it('lässt eine überholte Abfrage den Fortschritt nicht mehr schreiben', async () => {
    type Progress = (value: number) => void;
    const laeufe: { onProgress: Progress; resolve: (ids: Set<number>) => void }[] = [];
    const loadPersonIdsWithPhoto = vi.fn(
      (_ids: readonly number[], onProgress: Progress) =>
        new Promise<Set<number>>((resolve) => laeufe.push({ onProgress, resolve }))
    );
    const { loadFotoStatusFor, photoProgress } = useStudentList(
      deps({ fotoStatus: { loadPersonIdsWithPhoto } as unknown as FotoStatusService })
    );

    const erster = loadFotoStatusFor([7]);
    const zweiter = loadFotoStatusFor([8]);
    const [aelter, juenger] = laeufe;
    if (aelter === undefined || juenger === undefined) {
      throw new Error('beide Abfragen müssen laufen');
    }
    juenger.onProgress(0.25);

    // Der ältere Lauf meldet sich erst jetzt — sein Fortschritt ist überholt.
    aelter.onProgress(0.9);
    aelter.resolve(new Set([7]));
    await erster;
    expect(photoProgress.value).toBe(0.25);

    juenger.resolve(new Set());
    await zweiter;
    expect(photoProgress.value).toBe(1);
  });
});
