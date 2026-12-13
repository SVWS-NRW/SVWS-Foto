import { describe, it, expect, vi } from 'vitest';
import { ref, shallowRef } from 'vue';
import { useEditorAutoCrop } from './useEditorAutoCrop';
import type { AutoCrop } from '@/features/auto-crop/composables/useAutoCrop';
import { createPhotoEdit, type PhotoEdit } from '@/shared/types/photo-edit.types';

const anzeige = new Blob(['anzeige']);
const original = new Blob(['original']);
const crop = { left: 1, top: 2, width: 30, height: 40 };

function start(
  outcome: Awaited<ReturnType<AutoCrop['computeCropFor']>> | Error,
  displayBlob: Blob | null = anzeige
): {
  run: () => Promise<void>;
  autoHint: { value: string | null };
  setCrop: ReturnType<typeof vi.fn>;
  compute: ReturnType<typeof vi.fn>;
} {
  const compute =
    outcome instanceof Error ? vi.fn().mockRejectedValue(outcome) : vi.fn().mockResolvedValue(outcome);
  const autoCrop = {
    isDetecting: ref(false),
    error: ref<string | null>(null),
    computeCropFor: compute,
    computeEditFor: vi.fn(),
  } as unknown as AutoCrop;
  const setCrop = vi.fn();
  const editor = { edit: shallowRef<PhotoEdit>(createPhotoEdit({ aspectRatio: 1 })), setCrop };
  const result = useEditorAutoCrop(editor, { displayBlob: () => displayBlob }, () => original, autoCrop);
  return { run: result.run, autoHint: result.autoHint, setCrop, compute };
}

describe('useEditorAutoCrop', () => {
  it('erkennt auf dem Anzeigebild mit Seitenverhältnis und Rahmen-Stil und übernimmt den Zuschnitt', async () => {
    const { run, setCrop, compute } = start({ status: 'cropped', value: crop });

    await run();

    expect(compute).toHaveBeenCalledWith(anzeige, 1, 'passport');
    expect(setCrop).toHaveBeenCalledWith(crop);
  });

  it('greift ohne Anzeigebild auf das Original zurück', async () => {
    const { run, compute } = start({ status: 'cropped', value: crop }, null);

    await run();

    expect(compute).toHaveBeenCalledWith(original, 1, 'passport');
  });

  it('gibt einen Hinweis, wenn kein Gesicht erkannt wurde', async () => {
    const { run, autoHint, setCrop } = start({ status: 'noFace' });

    await run();

    expect(autoHint.value).toContain('Kein Gesicht');
    expect(setCrop).not.toHaveBeenCalled();
  });

  it('lässt ein überholtes Ergebnis fallen', async () => {
    const { run, autoHint, setCrop } = start({ status: 'superseded' });

    await run();

    expect(autoHint.value).toBeNull();
    expect(setCrop).not.toHaveBeenCalled();
  });

  it('schluckt den Fehler — die Meldung steht schon im Auto-Zuschnitt', async () => {
    const { run, setCrop } = start(new Error('wasm'));

    await expect(run()).resolves.toBeUndefined();
    expect(setCrop).not.toHaveBeenCalled();
  });
});
