import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { withSetup } from '@/shared/testing/with-setup';
import { usePhotoImport } from './usePhotoImport';
import type { PhotoFolderReaderService, FolderContents } from '@/shared/services/photo-folder-reader.service';
import type { PhotoThumbnailService } from '../services/photo-thumbnail.service';
import type { PhotoBatchSaveService } from '../services/photo-batch-save.service';
import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import type { SchuelerApiService } from '@/shared/api/schueler-api.service';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import { BatchSaveAbortedError } from '../services/batch-save-aborted.error';
import { SvwsApiError } from '@/shared/api/http/svws-api-error';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import { useStudentListStore } from '@/stores/student-list.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';

function fakeReader(overrides: Partial<PhotoFolderReaderService>): PhotoFolderReaderService {
  return { openFolder: vi.fn(), ...overrides } as unknown as PhotoFolderReaderService;
}

// Canvas-basierte Dienste im Test durch leichte Fakes ersetzen.
const fakeThumbnails = {
  generate: vi.fn().mockResolvedValue(new Map<string, Blob>()),
} as unknown as PhotoThumbnailService;
const fakeRender = {
  renderToBlob: vi.fn().mockResolvedValue(new Blob(['edited'])),
} as unknown as ImageRenderService;

const anEdit = createPhotoEdit({
  rotation: 90,
  crop: { left: 0, top: 0, width: 100, height: 100 },
  aspectRatio: 1,
});

function start(reader: PhotoFolderReaderService) {
  return withSetup(() => usePhotoImport({ reader, thumbnails: fakeThumbnails, render: fakeRender }));
}

function folder(fotos: string[]): FolderContents {
  return {
    directory: 'C:/fotos',
    fotos: fotos.map((fileName) => ({ fileName, blob: new Blob(['x']) })),
    bildimportTxt: null,
    metaXml: null,
  };
}

describe('usePhotoImport.selectAndReadFolder', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  it('macht einen Fehler des Ordnerdialogs sichtbar, statt ihn zu verschlucken', async () => {
    const reader = fakeReader({ openFolder: vi.fn().mockRejectedValue(new Error('forbidden path')) });
    const { result, app } = start(reader);

    await result.selectAndReadFolder();

    expect(result.errorMessage.value).not.toBeNull();
    expect(result.isBusy.value).toBe(false);
    app.unmount();
  });

  it('tut nichts (ohne Fehler), wenn der Anwender den Dialog abbricht', async () => {
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(null) });
    const { result, app } = start(reader);

    await result.selectAndReadFolder();

    expect(result.errorMessage.value).toBeNull();
    expect(result.tiles.value).toEqual([]);
    app.unmount();
  });

  it('liest den Ordner ein und erzeugt Kacheln', async () => {
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg', 'b.jpg'])) });
    const { result, app } = start(reader);

    await result.selectAndReadFolder();

    expect(result.errorMessage.value).toBeNull();
    expect(result.tiles.value.map((t) => t.fileName)).toEqual(['a.jpg', 'b.jpg']);
    app.unmount();
  });

  it('erzeugt Thumbnails und meldet den Vorschau-Fortschritt am Ende als fertig', async () => {
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg'])) });
    const { result, app } = start(reader);

    await result.selectAndReadFolder();

    expect(fakeThumbnails.generate).toHaveBeenCalled();
    expect(result.previewProgress.value).toBe(1);
    app.unmount();
  });

  it('markiert eine Kachel nach applyEdit als bearbeitet und stellt sie per resetEdit wieder her', async () => {
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg'])) });
    const { result, app } = start(reader);
    await result.selectAndReadFolder();

    await result.applyEdit('a.jpg', anEdit);

    expect(fakeRender.renderToBlob).toHaveBeenCalled();
    expect(result.getEdit('a.jpg')).toEqual(anEdit);
    expect(result.tiles.value.find((t) => t.id === 'a.jpg')?.isEdited).toBe(true);

    result.resetEdit('a.jpg');

    expect(result.getEdit('a.jpg')).toBeNull();
    expect(result.tiles.value.find((t) => t.id === 'a.jpg')?.isEdited).toBe(false);
    app.unmount();
  });
});

describe('usePhotoImport – Bearbeiten-Modus', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  const students = [
    { id: 1, nachname: 'Mohnblume', vorname: 'Anna' },
    { id: 2, nachname: 'Sonnenuhr', vorname: 'Ben' },
  ];

  function fakeApi(fotos: Map<number, string>): SchuelerApiService {
    return { getFotos: vi.fn().mockResolvedValue(fotos) } as unknown as SchuelerApiService;
  }

  function startEdit(api: SchuelerApiService, batchSave?: PhotoBatchSaveService) {
    return withSetup(() =>
      usePhotoImport({
        reader: fakeReader({}),
        thumbnails: fakeThumbnails,
        render: fakeRender,
        api,
        ...(batchSave ? { batchSave } : {}),
      })
    );
  }

  it('lädt vorhandene Fotos als bereits zugeordnete Schüler-Kacheln', async () => {
    const { result, app } = startEdit(
      fakeApi(
        new Map([
          [1, 'AAAA'],
          [2, 'BBBB'],
        ])
      )
    );

    await result.loadPersonPhotos(students);

    const tiles = result.tiles.value;
    expect(tiles).toHaveLength(2);
    expect(tiles.every((t) => t.status === 'assigned')).toBe(true);
    expect(tiles.map((t) => t.assignedPersonId)).toEqual([1, 2]);
    expect(tiles[0]?.displayName).toBe('Mohnblume, Anna');
    app.unmount();
  });

  it('lädt nur Schüler, für die der Server ein Foto liefert', async () => {
    const { result, app } = startEdit(fakeApi(new Map([[2, 'BBBB']])));

    await result.loadPersonPhotos(students);

    expect(result.tiles.value.map((t) => t.assignedPersonId)).toEqual([2]);
    app.unmount();
  });

  it('speichert im Bearbeiten-Modus nur die tatsächlich bearbeiteten Fotos', async () => {
    const saveAll = vi.fn().mockResolvedValue({ saved: 1, errors: new Map() });
    const batchSave = { saveAll } as unknown as PhotoBatchSaveService;
    const { result, app } = startEdit(
      fakeApi(
        new Map([
          [1, 'AAAA'],
          [2, 'BBBB'],
        ])
      ),
      batchSave
    );

    result.setWorkflowMode('edit');
    await result.loadPersonPhotos(students);
    await result.applyEdit('student-1.jpg', anEdit);

    await result.saveAll(500);

    const savedTiles = saveAll.mock.calls[0]?.[0] as PhotoTileViewModel[];
    expect(savedTiles.map((t) => t.assignedPersonId)).toEqual([1]);
    app.unmount();
  });
});

describe('usePhotoImport – Personenkreis', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  // Der Fotostatus gehört in den Store des AKTIVEN Personenkreises. Wurde der
  // Schüler-Store einmalig in setup() festgehalten, bekam eine Lehrkraft ihre
  // grüne Ampel nie - und ein zufällig gleich nummerierter Schüler bekam sie
  // fälschlich. Genau davor warnt der JSDoc von person-list.facade.
  it('vermerkt ein gespeichertes Foto im Lehrer-Store, wenn der Lehrermodus aktiv ist', async () => {
    const saveAll = vi.fn().mockResolvedValue({ saved: 1, errors: new Map() });
    const batchSave = { saveAll } as unknown as PhotoBatchSaveService;
    const api = {
      getFotos: vi.fn().mockResolvedValue(new Map([[7, 'AAAA']])),
    } as unknown as SchuelerApiService;
    const { result, app } = withSetup(() =>
      usePhotoImport({
        reader: fakeReader({}),
        thumbnails: fakeThumbnails,
        render: fakeRender,
        api,
        batchSave,
      })
    );

    usePersonModeStore().setModus('lehrer');
    result.setWorkflowMode('edit');
    await result.loadPersonPhotos([{ id: 7, nachname: 'Muehlrad', vorname: 'Eva' }]);
    await result.applyEdit('student-7.jpg', anEdit);
    await result.saveAll(500);

    expect(useTeacherListStore().fotoStatus.has(7)).toBe(true);
    expect(useStudentListStore().fotoStatus.has(7)).toBe(false);
    app.unmount();
  });
});

describe('usePhotoImport.saveAll — geschriebene Fotos verschwinden', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  // Nach dem Schreiben soll rechts nur das Offene stehen bleiben; sonst muss
  // man Erledigtes und Offenes von Hand auseinanderhalten.
  it('entfernt die geschriebenen Kacheln und lässt die unzugeordneten stehen', async () => {
    const saveAll = vi.fn().mockResolvedValue({ saved: 1, errors: new Map() });
    const batchSave = { saveAll } as unknown as PhotoBatchSaveService;
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg', 'b.jpg'])) });
    const { result, app } = withSetup(() =>
      usePhotoImport({ reader, thumbnails: fakeThumbnails, render: fakeRender, batchSave })
    );
    await result.selectAndReadFolder();
    const staging = usePhotoStagingStore();
    staging.assign('a.jpg', 1);
    staging.tiles = staging.tiles.map((entry) =>
      entry.id === 'a.jpg' ? { ...entry, status: 'assigned', assignedPersonId: 1 } : entry
    );

    await result.saveAll(500);

    expect(staging.tiles.map((entry) => entry.id)).toEqual(['b.jpg']);
    app.unmount();
  });

  it('lässt die Kacheln stehen, wenn das Schreiben fehlschlägt', async () => {
    // Bei einem abgelehnten Block ist NICHTS geschrieben. Verschwänden die
    // Kacheln trotzdem, wäre die Arbeit weg und der Anwender glaubte, es sei
    // alles erledigt.
    const saveAll = vi.fn().mockRejectedValue(new Error('400'));
    const batchSave = { saveAll } as unknown as PhotoBatchSaveService;
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg'])) });
    const { result, app } = withSetup(() =>
      usePhotoImport({ reader, thumbnails: fakeThumbnails, render: fakeRender, batchSave })
    );
    await result.selectAndReadFolder();
    const staging = usePhotoStagingStore();
    staging.tiles = staging.tiles.map((entry) => ({ ...entry, status: 'assigned', assignedPersonId: 1 }));

    await result.saveAll(500);

    expect(staging.tiles).toHaveLength(1);
    expect(result.errorMessage.value).not.toBeNull();
    app.unmount();
  });
});

describe('usePhotoImport.saveAll — abgelehnter Block nach gespeicherten', () => {
  it('zeigt, wie viele Fotos schon gespeichert wurden und warum der Server ablehnte', async () => {
    const abgelehnt = new SvwsApiError('PATCH /schueler/stammdaten', 500, 'kaputt');
    const saveAll = vi.fn().mockRejectedValue(new BatchSaveAbortedError(25, abgelehnt));
    const batchSave = { saveAll } as unknown as PhotoBatchSaveService;
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg'])) });
    const { result, app } = withSetup(() =>
      usePhotoImport({ reader, thumbnails: fakeThumbnails, render: fakeRender, batchSave })
    );
    await result.selectAndReadFolder();
    const staging = usePhotoStagingStore();
    staging.tiles = staging.tiles.map((entry) => ({ ...entry, status: 'assigned', assignedPersonId: 1 }));

    await result.saveAll(500);

    expect(result.errorMessage.value).toBe(
      '25 Fotos wurden gespeichert, danach lehnte der Server ab: Auf dem SVWS-Server ist ein unerwarteter Fehler aufgetreten (500).'
    );
    expect(staging.tiles).toHaveLength(1);
    app.unmount();
  });
});

describe('usePhotoImport.saveAll — Abbruch nach gespeicherten Fotos', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  // Die schon geschriebenen Fotos stehen auf dem Server. Blieben sie rechts
  // stehen, schriebe ein zweiter Versuch sie ein weiteres Mal.
  it('behandelt die schon gespeicherten Fotos wie bei vollem Erfolg', async () => {
    const abgelehnt = new SvwsApiError('PATCH /schueler/stammdaten', 500, 'kaputt');
    const saveAll = vi.fn().mockRejectedValue(new BatchSaveAbortedError(2, abgelehnt, [1, 2]));
    const batchSave = { saveAll } as unknown as PhotoBatchSaveService;
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg', 'b.jpg', 'c.jpg'])) });
    const { result, app } = withSetup(() =>
      usePhotoImport({ reader, thumbnails: fakeThumbnails, render: fakeRender, batchSave })
    );
    await result.selectAndReadFolder();
    const staging = usePhotoStagingStore();
    staging.tiles = staging.tiles.map((entry, index) => ({
      ...entry,
      status: 'assigned',
      assignedPersonId: index + 1,
    }));

    await result.saveAll(500);

    expect(staging.tiles.map((entry) => entry.id)).toEqual(['c.jpg']);
    expect([...useStudentListStore().fotoStatus].sort()).toEqual([1, 2]);
    expect(URL.revokeObjectURL).toHaveBeenCalled();
    expect(result.errorMessage.value).toMatch(/^2 Fotos wurden gespeichert, danach lehnte der Server ab/);
    app.unmount();
  });
});

describe('usePhotoImport.saveAll — Aufräumen nach einem Abbruch scheitert', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  it('behält die Meldung des Servers, auch wenn das Nachziehen des Fotostatus wirft', async () => {
    const abgelehnt = new SvwsApiError('PATCH /schueler/stammdaten', 500, 'kaputt');
    const saveAll = vi.fn().mockRejectedValue(new BatchSaveAbortedError(1, abgelehnt, [1]));
    const batchSave = { saveAll } as unknown as PhotoBatchSaveService;
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg', 'b.jpg'])) });
    const { result, app } = withSetup(() =>
      usePhotoImport({ reader, thumbnails: fakeThumbnails, render: fakeRender, batchSave })
    );
    await result.selectAndReadFolder();
    usePhotoStagingStore().tiles = usePhotoStagingStore().tiles.map((entry, index) => ({
      ...entry,
      status: 'assigned',
      assignedPersonId: index + 1,
    }));
    vi.spyOn(useStudentListStore(), 'markHasFoto').mockImplementation(() => {
      throw new Error('Store kaputt');
    });

    await result.saveAll(500);

    expect(result.errorMessage.value).toMatch(/^1 Fotos? wurde/);
    expect(result.errorMessage.value).not.toContain('Store kaputt');
    expect(result.isBusy.value).toBe(false);
    app.unmount();
  });
});

describe('usePhotoImport.saveAll — Abbruch im Bearbeiten-Modus', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  // Im Bearbeiten-Modus gehört jede Kachel fest zu ihrer Person: Auch nach
  // einem Abbruch bleiben alle Kacheln stehen, nur der Fotostatus der schon
  // gespeicherten Personen wird nachgezogen.
  it('lässt die Kacheln stehen und vermerkt die gespeicherten Fotos', async () => {
    const abgelehnt = new SvwsApiError('PATCH /schueler/stammdaten', 500, 'kaputt');
    const saveAll = vi.fn().mockRejectedValue(new BatchSaveAbortedError(1, abgelehnt, [1]));
    const batchSave = { saveAll } as unknown as PhotoBatchSaveService;
    const api = {
      getFotos: vi.fn().mockResolvedValue(
        new Map([
          [1, 'AAAA'],
          [2, 'BBBB'],
        ])
      ),
    } as unknown as SchuelerApiService;
    const { result, app } = withSetup(() =>
      usePhotoImport({
        reader: fakeReader({}),
        thumbnails: fakeThumbnails,
        render: fakeRender,
        api,
        batchSave,
      })
    );
    result.setWorkflowMode('edit');
    await result.loadPersonPhotos([
      { id: 1, nachname: 'Mohnblume', vorname: 'Anna' },
      { id: 2, nachname: 'Seifenkiste', vorname: 'Ben' },
    ]);
    await result.applyEdit('student-1.jpg', anEdit);
    await result.applyEdit('student-2.jpg', anEdit);

    await result.saveAll(500);

    expect(usePhotoStagingStore().tiles).toHaveLength(2);
    expect([...useStudentListStore().fotoStatus]).toEqual([1]);
    expect(result.errorMessage.value).toMatch(/^1 Fotos? wurde/);
    app.unmount();
  });
});

describe('usePhotoImport.discardWorkingState', () => {
  beforeEach(() => {
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  it('leert Ordner und Kacheln — beim Moduswechsel gehören sie zur anderen Liste', async () => {
    // Ein Foto, das einer Schülerin zugeordnet ist, darf im Lehrermodus nicht
    // stehenbleiben: Dieselbe Kennung meint dort jemand anderen.
    const reader = fakeReader({ openFolder: vi.fn().mockResolvedValue(folder(['a.jpg'])) });
    const { result, app } = start(reader);
    await result.selectAndReadFolder();
    expect(result.tiles.value).toHaveLength(1);

    result.discardWorkingState();

    expect(result.tiles.value).toHaveLength(0);
    expect(result.folder.value).toBeNull();
    app.unmount();
  });
});
