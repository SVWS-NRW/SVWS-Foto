import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import { withSetup } from '@/shared/testing/with-setup';
import { useWorkspaceSettings } from './useWorkspaceSettings';

const settings = ref({ targetSize: 640, einwilligungsart: 'foto' });
const load = vi.fn(async () => undefined);
const setSelection = vi.fn();

vi.mock('@/features/settings/composables/useConnectionSettings', () => ({
  useConnectionSettings: (): { settings: typeof settings; load: typeof load } => ({ settings, load }),
}));
vi.mock('@/features/consent/composables/useConsentStatus', () => ({
  useConsentStatus: (): { setSelection: typeof setSelection } => ({ setSelection }),
}));

describe('useWorkspaceSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    settings.value = { targetSize: 640, einwilligungsart: 'foto' };
  });

  it('übernimmt nach dem Laden Zielgröße und Einwilligungsart', async () => {
    const { result, app } = withSetup(() => useWorkspaceSettings());
    expect(result.targetSize.value).toBe(500);

    await flushPromises();

    expect(load).toHaveBeenCalledTimes(1);
    expect(result.targetSize.value).toBe(640);
    expect(setSelection).toHaveBeenCalledWith('foto');
    app.unmount();
  });

  it('startet auch, wenn das Laden scheitert', async () => {
    load.mockRejectedValueOnce(new Error('kaputt'));
    const { result, app } = withSetup(() => useWorkspaceSettings());

    await flushPromises();

    expect(result.targetSize.value).toBe(640);
    app.unmount();
  });

  it('bewertet nach dem Speichern Zielgröße und Badges neu', async () => {
    const { result, app } = withSetup(() => useWorkspaceSettings());
    await flushPromises();
    settings.value = { targetSize: 640, einwilligungsart: 'keine' };

    result.onSaved(800);

    expect(result.targetSize.value).toBe(800);
    expect(setSelection).toHaveBeenLastCalledWith('keine');
    app.unmount();
  });

  it('lässt einen Fehler der Badges den Start nicht scheitern', async () => {
    const fehler = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    setSelection.mockImplementationOnce(() => {
      throw new Error('Badge');
    });
    const { result, app } = withSetup(() => useWorkspaceSettings());

    await flushPromises();

    expect(result.targetSize.value).toBe(640);
    expect(fehler).toHaveBeenCalled();
    fehler.mockRestore();
    app.unmount();
  });
});
