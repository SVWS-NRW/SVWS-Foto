import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Stellt ein matchMedia bereit, das jsdom nicht mitbringt.
 * @param dark - simulierte OS-Einstellung (prefers-color-scheme: dark)
 */
function stubMatchMedia(dark: boolean): void {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: dark,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }) as unknown as typeof window.matchMedia;
}

/** Lädt das Modul frisch, damit der Singleton-Zustand pro Test zurückgesetzt ist. */
async function loadFresh() {
  vi.resetModules();
  return import('./useTheme');
}

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('folgt per Default dem OS (system) – hell, wenn OS hell', async () => {
    const { useTheme } = await loadFresh();
    const { mode, isDark } = useTheme();
    expect(mode.value).toBe('system');
    expect(isDark.value).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('erkennt dunkles OS im system-Modus', async () => {
    stubMatchMedia(true);
    const { useTheme } = await loadFresh();
    const { isDark } = useTheme();
    expect(isDark.value).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('toggle setzt feste Dunkel-Wahl, ergänzt die Klasse und persistiert', async () => {
    const { useTheme } = await loadFresh();
    const { mode, isDark, toggle } = useTheme();
    toggle();
    expect(mode.value).toBe('dark');
    expect(isDark.value).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('dark-mode')).toBe('dark');
  });

  it('setMode("light") entfernt die Klasse wieder', async () => {
    const { useTheme } = await loadFresh();
    const { setMode } = useTheme();
    setMode('dark');
    setMode('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('dark-mode')).toBe('light');
  });

  it('stellt die gespeicherte Wahl beim Start wieder her', async () => {
    localStorage.setItem('dark-mode', 'dark');
    const { useTheme } = await loadFresh();
    const { mode } = useTheme();
    expect(mode.value).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('übernimmt einen Wert unter dem früheren Schlüssel und entfernt ihn', async () => {
    localStorage.setItem('svws-theme', 'dark');
    const { useTheme } = await loadFresh();
    const { mode } = useTheme();
    expect(mode.value).toBe('dark');
    expect(localStorage.getItem('dark-mode')).toBe('dark');
    expect(localStorage.getItem('svws-theme')).toBeNull();
  });

  it('der gemeinsame Schlüssel hat Vorrang vor dem früheren', async () => {
    localStorage.setItem('dark-mode', 'light');
    localStorage.setItem('svws-theme', 'dark');
    const { useTheme } = await loadFresh();
    expect(useTheme().mode.value).toBe('light');
  });
});
