import { describe, it, expect, vi } from 'vitest';
import { ref, nextTick, type Ref } from 'vue';
import { withSetup } from '@/shared/testing/with-setup';
import { usePersonPhoto, type StudentPhoto } from './usePersonPhoto';
import type { SchuelerApiService } from '@/shared/api/schueler-api.service';

/** Schüler-API-Attrappe; `getFoto` wird je Test vorgegeben. */
function fakeApi(getFoto: SchuelerApiService['getFoto']): SchuelerApiService {
  return { getFoto } as unknown as SchuelerApiService;
}

/** Startet das Composable mit einer steuerbaren Auswahl. */
function start(
  api: SchuelerApiService,
  initial: number | null = 1
): StudentPhoto & { idSchueler: Ref<number | null> } {
  const idSchueler = ref<number | null>(initial);
  const { result } = withSetup(() => usePersonPhoto(() => idSchueler.value, undefined, api));
  return { ...result, idSchueler };
}

describe('usePersonPhoto', () => {
  it('baut aus dem gespeicherten Foto eine anzeigefertige data-URL', async () => {
    const api = fakeApi(vi.fn().mockResolvedValue('BASE64'));

    const { previewUrl, isLoading } = start(api);
    await nextTick();

    expect(previewUrl.value).toBe('data:image/jpeg;base64,BASE64');
    expect(isLoading.value).toBe(false);
  });

  it('liefert null, wenn der Schüler kein Foto hat', async () => {
    const api = fakeApi(vi.fn().mockResolvedValue(null));

    const { previewUrl } = start(api);
    await nextTick();

    expect(previewUrl.value).toBeNull();
  });

  it('fragt ohne Auswahl gar nicht erst an', async () => {
    const getFoto = vi.fn();

    const { previewUrl, isLoading } = start(fakeApi(getFoto), null);
    await nextTick();

    expect(getFoto).not.toHaveBeenCalled();
    expect(previewUrl.value).toBeNull();
    expect(isLoading.value).toBe(false);
  });

  it('meldet einen Fehler nicht nach aussen, sondern zeigt kein Foto', async () => {
    const api = fakeApi(vi.fn().mockRejectedValue(new Error('403')));

    const { previewUrl, isLoading } = start(api);
    await nextTick();

    expect(previewUrl.value).toBeNull();
    expect(isLoading.value).toBe(false);
  });

  it('verwirft die Antwort einer überholten Anfrage', async () => {
    // Erste Anfrage antwortet absichtlich später als die zweite.
    const getFoto = vi.fn((id: number) =>
      id === 1
        ? new Promise<string>((resolve) => setTimeout(() => resolve('ALT'), 20))
        : Promise.resolve('NEU')
    );

    const { previewUrl, idSchueler } = start(fakeApi(getFoto as unknown as SchuelerApiService['getFoto']), 1);
    idSchueler.value = 2;
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 40));

    // Ohne Absicherung würde hier die späte Antwort 'ALT' das Bild überschreiben.
    expect(previewUrl.value).toBe('data:image/jpeg;base64,NEU');
  });
});
