import { describe, it, expect, vi } from 'vitest';
import { MediapipeAssetsService, type FetchBytes } from './mediapipe-assets.service';

const url = (file: string): string => new URL(`mediapipe/${file}`, document.baseURI).href;

/** Dienst mit Attrappen für Dateizugriff und Blob-URLs. */
function setup(fetchBytes: FetchBytes = vi.fn(async (u: string) => new TextEncoder().encode(u))) {
  const blobs: Blob[] = [];
  const revoke = vi.fn();
  const service = new MediapipeAssetsService(
    fetchBytes,
    (blob) => {
      blobs.push(blob);
      return 'blob:runtime';
    },
    revoke
  );
  return { service, blobs, revoke, fetchBytes };
}

describe('MediapipeAssetsService', () => {
  it('lädt mit SIMD die SIMD-Runtime und das Modell, alles mit Endung .js', async () => {
    const { service, fetchBytes } = setup();
    const assets = await service.load(async () => true);

    expect(fetchBytes).toHaveBeenCalledWith(url('vision_wasm_internal.wasm.js'));
    expect(fetchBytes).toHaveBeenCalledWith(url('blaze_face_short_range.tflite.js'));
    expect(assets.fileset).toEqual({
      wasmLoaderPath: url('vision_wasm_internal.js'),
      wasmBinaryPath: 'blob:runtime',
    });
    expect(new TextDecoder().decode(assets.model)).toBe(url('blaze_face_short_range.tflite.js'));
  });

  it('nimmt ohne SIMD die Nosimd-Runtime', async () => {
    const { service, fetchBytes } = setup();
    const assets = await service.load(async () => false);

    expect(fetchBytes).toHaveBeenCalledWith(url('vision_wasm_nosimd_internal.wasm.js'));
    expect(assets.fileset.wasmLoaderPath).toBe(url('vision_wasm_nosimd_internal.js'));
  });

  it('übergibt die Runtime-Bytes unverändert als WASM-Blob und gibt die URL wieder frei', async () => {
    const { service, blobs, revoke } = setup();
    const assets = await service.load(async () => true);

    expect(blobs[0]?.type).toBe('application/wasm');
    expect(await blobs[0]?.text()).toBe(url('vision_wasm_internal.wasm.js'));
    expect(revoke).not.toHaveBeenCalled();
    assets.release();
    expect(revoke).toHaveBeenCalledWith('blob:runtime');
  });

  it('reicht Lesefehler weiter und erzeugt dann keine Blob-URL', async () => {
    const { service, blobs } = setup(vi.fn(async () => Promise.reject(new Error('HTTP 404'))));
    await expect(service.load(async () => true)).rejects.toThrow('HTTP 404');
    expect(blobs).toHaveLength(0);
  });

  it('wertet HTTP-Fehler beim echten Abruf als Fehler', async () => {
    const fetchMock = vi.fn(async () => new Response('nicht gefunden', { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    try {
      await expect(new MediapipeAssetsService().load(async () => true)).rejects.toThrow(/HTTP 404/);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('liest beim echten Abruf die Bytes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(new Uint8Array([1, 2, 3])))
    );
    const created: Blob[] = [];
    try {
      const service = new MediapipeAssetsService(undefined, (blob) => {
        created.push(blob);
        return 'blob:x';
      });
      const assets = await service.load(async () => true);
      expect([...assets.model]).toEqual([1, 2, 3]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
