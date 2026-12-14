import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePersonPhotoEdit } from './usePersonPhotoEdit';
import { useStudentListStore } from '@/stores/student-list.store';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import { usePersonModeStore } from '@/stores/person-mode.store';
import type { SchuelerApiService } from '@/shared/api/schueler-api.service';
import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import { ImageError } from '@/shared/services/image-error.service';
import { SvwsApiError } from '@/shared/api/http/svws-api-error';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';

/** Minimal gültiges Base64 („AAAA“ -> 3 Bytes). */
const FOTO = 'AAAA';
const edit = createPhotoEdit({ crop: { left: 0, top: 0, width: 100, height: 100 } });

function start(overrides: { getFoto?: unknown; patchFoto?: unknown; renderToBase64?: unknown } = {}) {
  const api = {
    getFoto: vi.fn().mockResolvedValue(FOTO),
    patchFoto: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as SchuelerApiService;
  const render = {
    renderToBase64: vi.fn().mockResolvedValue('NEU'),
    ...overrides,
  } as unknown as ImageRenderService;
  return { editor: usePersonPhotoEdit(api, render), api, render };
}

describe('usePersonPhotoEdit.open', () => {
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => vi.restoreAllMocks());

  it('lädt das gespeicherte Foto und öffnet den Editor', async () => {
    const { editor, api } = start();

    await editor.open(7);

    expect(api.getFoto).toHaveBeenCalledWith(7);
    expect(editor.isVisible.value).toBe(true);
    expect(editor.idSchueler.value).toBe(7);
    expect(editor.blob.value).toBeInstanceOf(Blob);
    expect(editor.isBusy.value).toBe(false);
  });

  it('meldet, wenn kein Foto gespeichert ist, und öffnet nicht', async () => {
    const { editor } = start({ getFoto: vi.fn().mockResolvedValue(null) });

    await editor.open(7);

    expect(editor.isVisible.value).toBe(false);
    expect(editor.errorMessage.value).not.toBeNull();
  });

  it('macht einen Ladefehler sichtbar', async () => {
    const { editor } = start({ getFoto: vi.fn().mockRejectedValue(new SvwsApiError('GET /x', null, 'weg')) });

    await editor.open(7);

    expect(editor.isVisible.value).toBe(false);
    expect(editor.errorMessage.value).toContain('nicht erreichbar');
    expect(editor.isBusy.value).toBe(false);
  });
});

describe('usePersonPhotoEdit.save', () => {
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => vi.restoreAllMocks());

  it('rendert auf die Zielgröße und schreibt genau diesen Schüler zurück', async () => {
    const { editor, api, render } = start();
    await editor.open(7);

    const gespeichert = await editor.save(edit, 400);

    expect(gespeichert).toBe(true);
    expect(render.renderToBase64).toHaveBeenCalledWith(expect.any(Blob), edit, 400);
    expect(api.patchFoto).toHaveBeenCalledWith({ id: 7, foto: 'NEU' });
  });

  it('vermerkt den Schüler als „hat Foto“ und stößt die Vorschau an', async () => {
    const store = useStudentListStore();
    const { editor } = start();
    await editor.open(7);
    const vorher = store.fotoVersion;

    await editor.save(edit, 400);

    expect(store.personIdsWithPhoto).toContain(7);
    expect(store.fotoVersion).toBeGreaterThan(vorher);
  });

  it('vermerkt im Lehrermodus die Lehrkraft — nicht den Schüler-Store', async () => {
    usePersonModeStore().setModus('lehrer');
    const lehrer = useTeacherListStore();
    const schueler = useStudentListStore();
    const { editor } = start();
    await editor.open(7);
    const vorher = lehrer.fotoVersion;

    await editor.save(edit, 400);

    expect(lehrer.personIdsWithPhoto).toContain(7);
    expect(lehrer.fotoVersion).toBeGreaterThan(vorher);
    expect(schueler.personIdsWithPhoto).not.toContain(7);
  });

  it('schließt den Editor nach dem Speichern', async () => {
    const { editor } = start();
    await editor.open(7);

    await editor.save(edit, 400);

    expect(editor.isVisible.value).toBe(false);
    expect(editor.blob.value).toBeNull();
  });

  it('tut nichts, solange kein Foto geladen ist', async () => {
    const { editor, api } = start();

    expect(await editor.save(edit, 400)).toBe(false);
    expect(api.patchFoto).not.toHaveBeenCalled();
  });

  it('meldet einen Renderfehler als Bildfehler und speichert nicht', async () => {
    const { editor, api } = start({ renderToBase64: vi.fn().mockRejectedValue(new ImageError('canvas')) });
    await editor.open(7);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(await editor.save(edit, 400)).toBe(false);
    expect(editor.errorMessage.value).toContain('Canvas');
    expect(api.patchFoto).not.toHaveBeenCalled();
    expect(editor.isVisible.value).toBe(true);
  });

  it('meldet einen Übertragungsfehler mit der Servermeldung', async () => {
    const { editor } = start({
      patchFoto: vi.fn().mockRejectedValue(new SvwsApiError('PATCH /x', 403, 'verboten')),
    });
    await editor.open(7);

    expect(await editor.save(edit, 400)).toBe(false);
    expect(editor.errorMessage.value).toContain('Keine Berechtigung');
    expect(editor.isVisible.value).toBe(true);
  });
});

describe('usePersonPhotoEdit.close', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('gibt das geladene Original wieder frei', async () => {
    const { editor } = start();
    await editor.open(7);

    editor.close();

    expect(editor.isVisible.value).toBe(false);
    expect(editor.idSchueler.value).toBeNull();
    expect(editor.blob.value).toBeNull();
  });
});
