import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { computed, nextTick, ref } from 'vue';
import { useEffectiveFilter } from './useEffectiveFilter';
import { withSetup } from '@/shared/testing/with-setup';

interface TestFilter {
  readonly suchtext: string;
  readonly idKlasse: number | null;
}

function start(): { source: { value: TestFilter }; effective: { value: TestFilter }; unmount: () => void } {
  const source = ref<TestFilter>({ suchtext: '', idKlasse: null });
  const { result, app } = withSetup(() => useEffectiveFilter(computed(() => source.value)));
  return { source, effective: result, unmount: () => app.unmount() };
}

describe('useEffectiveFilter', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('übernimmt den Suchtext erst nach 250 ms ohne Änderung', async () => {
    const { source, effective, unmount } = start();

    source.value = { ...source.value, suchtext: 'Bea' };
    await nextTick();
    vi.advanceTimersByTime(249);
    expect(effective.value.suchtext).toBe('');

    vi.advanceTimersByTime(1);
    expect(effective.value.suchtext).toBe('Bea');
    unmount();
  });

  it('reicht alle übrigen Felder sofort durch', async () => {
    const { source, effective, unmount } = start();

    source.value = { suchtext: 'Bea', idKlasse: 5 };
    await nextTick();

    expect(effective.value.idKlasse).toBe(5);
    expect(effective.value.suchtext).toBe('');
    unmount();
  });

  it('startet mit dem aktuellen Suchtext, ohne zu warten', () => {
    const source = ref<TestFilter>({ suchtext: 'Beurlaubt', idKlasse: null });
    const { result, app } = withSetup(() => useEffectiveFilter(computed(() => source.value)));

    expect(result.value.suchtext).toBe('Beurlaubt');
    app.unmount();
  });
});
