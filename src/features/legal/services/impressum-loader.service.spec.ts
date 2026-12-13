import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SvwsFotoBridge } from '@/shared/platform/electron-bridge.types';
import { ImpressumLoaderService } from './impressum-loader.service';

type Scope = typeof globalThis & { __IMPRESSUM_MARKDOWN__?: unknown };

const NOT_FOUND =
  'Weder „impressum.js“ noch „impressum.example.js“ wurden gefunden. ' +
  'Bitte „impressum.example.js“ in „impressum.js“ umbenennen und die Schuldaten eintragen.';

/** Skriptlader, der pro Datei einen Text setzt oder (bei fehlendem Eintrag) fehlschlägt. */
function loaderFor(files: Record<string, string>): (url: string) => Promise<void> {
  return vi.fn(async (url: string) => {
    const text = files[url];
    if (text === undefined) throw new Error('fehlt');
    (globalThis as Scope).__IMPRESSUM_MARKDOWN__ = text;
  });
}

function bridgeReading(source: string | null): SvwsFotoBridge {
  return {
    secrets: {
      isAvailable: async () => false,
      get: async () => null,
      set: async () => undefined,
      remove: async () => undefined,
    },
    setTrustSelfSigned: async () => undefined,
    readImpressum: async () => source,
  };
}

describe('ImpressumLoaderService', () => {
  afterEach(() => {
    delete (globalThis as Scope).__IMPRESSUM_MARKDOWN__;
  });

  it('Web: nutzt impressum.js, wenn vorhanden', async () => {
    const loader = loaderFor({ 'impressum.js': 'Eigenes', 'impressum.example.js': 'Beispiel' });
    await expect(new ImpressumLoaderService(null, loader).load()).resolves.toBe('Eigenes');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('Web: fehlt impressum.js, lädt das Beispiel', async () => {
    const loader = loaderFor({ 'impressum.example.js': 'Beispiel' });
    await expect(new ImpressumLoaderService(null, loader).load()).resolves.toBe('Beispiel');
  });

  it('Web: beide fehlen, Fehler mit Anwendertext', async () => {
    await expect(new ImpressumLoaderService(null, loaderFor({})).load()).rejects.toThrow(NOT_FOUND);
  });

  it('Web: eine impressum.js ohne Text gilt als unbrauchbar, das Beispiel springt ein', async () => {
    const loader = vi.fn(async (url: string) => {
      if (url === 'impressum.example.js') (globalThis as Scope).__IMPRESSUM_MARKDOWN__ = 'Beispiel';
    });
    await expect(new ImpressumLoaderService(null, loader).load()).resolves.toBe('Beispiel');
  });

  it('Desktop: nutzt den Text der Brücke', async () => {
    const source = 'window.__IMPRESSUM_MARKDOWN__ = `**Schule**\\nStraße \\`1\\``;';
    const loader = loaderFor({ 'impressum.example.js': 'Beispiel' });
    const text = await new ImpressumLoaderService(bridgeReading(source), loader).load();
    expect(text).toBe('**Schule**\nStraße `1`');
    expect(loader).not.toHaveBeenCalled();
  });

  it('Desktop: löst Escapes wie ein Template-Literal auf', async () => {
    const literal = String.raw`a\tb\\c\"d\'e\u00e4\u{1F600}\x41`;
    const source = 'window.__IMPRESSUM_MARKDOWN__ = `' + literal + '`;';
    const text = await new ImpressumLoaderService(bridgeReading(source), loaderFor({})).load();
    expect(text).toBe('a\tb\\c"d\'e\u00e4\u{1F600}A');
  });

  it('Desktop: endet am ersten unmaskierten Backtick, auch mit Kommentar danach', async () => {
    const source = 'window.__IMPRESSUM_MARKDOWN__ = `Text`;\n// Hinweis: nutze `Backticks` im Kommentar\n';
    const text = await new ImpressumLoaderService(bridgeReading(source), loaderFor({})).load();
    expect(text).toBe('Text');
  });

  it('Desktop: nicht geschlossenes Literal gilt als kaputt', async () => {
    const loader = loaderFor({ 'impressum.example.js': 'Beispiel' });
    const source = 'window.__IMPRESSUM_MARKDOWN__ = `offen';
    await expect(new ImpressumLoaderService(bridgeReading(source), loader).load()).resolves.toBe('Beispiel');
  });

  it('Desktop: ohne Datei (null) kommt das Beispiel aus public/', async () => {
    const loader = loaderFor({ 'impressum.example.js': 'Beispiel' });
    await expect(new ImpressumLoaderService(bridgeReading(null), loader).load()).resolves.toBe('Beispiel');
    expect(loader).toHaveBeenCalledWith('impressum.example.js');
    expect(loader).not.toHaveBeenCalledWith('impressum.js');
  });

  it('Desktop: kaputte Datei fällt auf das Beispiel zurück', async () => {
    const loader = loaderFor({ 'impressum.example.js': 'Beispiel' });
    await expect(new ImpressumLoaderService(bridgeReading('kein Skript'), loader).load()).resolves.toBe(
      'Beispiel'
    );
  });

  it('Desktop: Fehler der Brücke und fehlendes Beispiel ergeben den Anwendertext', async () => {
    const bridge = bridgeReading(null);
    bridge.readImpressum = async () => {
      throw new Error('IPC');
    };
    await expect(new ImpressumLoaderService(bridge, loaderFor({})).load()).rejects.toThrow(NOT_FOUND);
  });
});
