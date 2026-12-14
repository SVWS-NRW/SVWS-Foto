import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FaceDetectionService } from './face-detection.service';
import { FaceBoxService } from './face-box.service';
import { FaceTilingService } from './face-tiling.service';
import { MediapipeAssetsService } from './mediapipe-assets.service';
import { ImageError } from '@/shared/services/image-error.service';

const mediapipe = vi.hoisted(() => ({
  createFromOptions: vi.fn(),
  isSimdSupported: vi.fn(),
}));
vi.mock('@mediapipe/tasks-vision', () => ({
  FaceDetector: { createFromOptions: mediapipe.createFromOptions },
  FilesetResolver: { isSimdSupported: mediapipe.isSimdSupported },
}));

const MODEL = new Uint8Array([7, 7]);
const release = vi.fn();
const loadAssets = vi.fn();

/** Dienst mit Attrappe für das Laden von Runtime und Modell (kein `fetch`). */
function createService(): FaceDetectionService {
  const assets = new MediapipeAssetsService();
  vi.spyOn(assets, 'load').mockImplementation(loadAssets);
  return new FaceDetectionService(new FaceBoxService(), new FaceTilingService(), assets);
}

/** Ein Detektor, der stets dieselbe Detektion liefert. */
function fakeDetector(): { detect: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> } {
  return {
    detect: vi.fn().mockReturnValue({
      detections: [
        {
          boundingBox: { originX: 10, originY: 20, width: 30, height: 40 },
          keypoints: [],
          categories: [{ score: 0.8 }],
        },
      ],
    }),
    close: vi.fn(),
  };
}

function canvas(width: number, height: number): HTMLCanvasElement {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element;
}

describe('FaceDetectionService', () => {
  beforeEach(() => {
    mediapipe.createFromOptions.mockReset();
    mediapipe.isSimdSupported.mockReset().mockResolvedValue(true);
    release.mockReset();
    loadAssets.mockReset().mockResolvedValue({
      fileset: { wasmLoaderPath: 'loader.js', wasmBinaryPath: 'blob:wasm' },
      model: MODEL,
      release,
    });
  });

  it('lädt den Detektor bei parallelen Aufrufen genau einmal, mit den gebündelten Assets', async () => {
    mediapipe.createFromOptions.mockResolvedValue(fakeDetector());
    const service = createService();

    await Promise.all([service.load(), service.load()]);

    expect(mediapipe.createFromOptions).toHaveBeenCalledTimes(1);
    expect(mediapipe.createFromOptions).toHaveBeenCalledWith(
      { wasmLoaderPath: 'loader.js', wasmBinaryPath: 'blob:wasm' },
      { baseOptions: { modelAssetBuffer: MODEL }, runningMode: 'IMAGE', minDetectionConfidence: 0.5 }
    );
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('fragt die SIMD-Unterstützung bei MediaPipe nach', async () => {
    mediapipe.createFromOptions.mockResolvedValue(fakeDetector());
    await createService().load();

    const [hasSimd] = loadAssets.mock.calls[0] as [() => Promise<boolean>];
    await expect(hasSimd()).resolves.toBe(true);
    expect(mediapipe.isSimdSupported).toHaveBeenCalled();
  });

  it('gibt die Runtime-URL auch frei, wenn der Detektor nicht entsteht', async () => {
    mediapipe.createFromOptions.mockRejectedValueOnce(new Error('kaputt'));
    await expect(createService().load()).rejects.toMatchObject({ kind: 'modelLoad' });
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('meldet fehlende Dateien als modelLoad', async () => {
    loadAssets.mockRejectedValueOnce(new Error('HTTP 404'));
    await expect(createService().load()).rejects.toMatchObject({ kind: 'modelLoad' });
    expect(mediapipe.createFromOptions).not.toHaveBeenCalled();
  });

  it('meldet ein fehlendes Modell als modelLoad und lädt beim nächsten Versuch neu', async () => {
    mediapipe.createFromOptions.mockRejectedValueOnce(new Error('404')).mockResolvedValue(fakeDetector());
    const service = createService();

    await expect(service.load()).rejects.toMatchObject({ kind: 'modelLoad' });
    await expect(service.load()).resolves.toBeUndefined();
    expect(mediapipe.createFromOptions).toHaveBeenCalledTimes(2);
  });

  it('rechnet die Treffer auf einem Canvas in Gesichtsboxen um', async () => {
    mediapipe.createFromOptions.mockResolvedValue(fakeDetector());
    const service = createService();

    const result = await service.detectInCanvas(canvas(320, 240));

    expect(result.image).toEqual({ width: 320, height: 240 });
    expect(result.faces).toEqual([{ left: 10, top: 20, width: 30, height: 40, score: 0.8 }]);
  });

  it('sucht nur im ganzen Bild, wenn dort ein Gesicht gefunden wird', async () => {
    const detector = fakeDetector();
    mediapipe.createFromOptions.mockResolvedValue(detector);
    const service = createService();

    await service.detectInCanvas(canvas(3000, 2400));

    expect(detector.detect).toHaveBeenCalledTimes(1);
  });

  it('sucht ein zu kleines Gesicht in Kacheln und rechnet es ins Gesamtbild zurück', async () => {
    const detector = fakeDetector();
    const hit = { boundingBox: { originX: 10, originY: 20, width: 30, height: 40 }, keypoints: [] };
    detector.detect.mockReturnValueOnce({ detections: [] }).mockReturnValue({ detections: [hit] });
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D);
    mediapipe.createFromOptions.mockResolvedValue(detector);
    const service = createService();

    const result = await service.detectInCanvas(canvas(3000, 3000));

    expect(detector.detect.mock.calls.length).toBeGreaterThan(1);
    // Erste Kachel: links oben, 1000 px Kante, verkleinert auf 256 px.
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1000, 1000, 0, 0, 256, 256);
    expect(result.image).toEqual({ width: 3000, height: 3000 });
    expect(result.faces[0]).toEqual({
      left: 10 * (1000 / 256),
      top: 20 * (1000 / 256),
      width: 30 * (1000 / 256),
      height: 40 * (1000 / 256),
    });
    vi.restoreAllMocks();
  });

  it('klassifiziert eine Ausnahme des Modells als detection', async () => {
    const detector = fakeDetector();
    detector.detect.mockImplementation(() => {
      throw new Error('wasm');
    });
    mediapipe.createFromOptions.mockResolvedValue(detector);
    const service = createService();

    const failure = await service.detectInCanvas(canvas(10, 10)).catch((cause: unknown) => cause);

    expect(failure).toBeInstanceOf(ImageError);
    expect(failure).toMatchObject({ kind: 'detection' });
  });

  it('gibt den Detektor frei und lädt danach neu', async () => {
    const detector = fakeDetector();
    mediapipe.createFromOptions.mockResolvedValue(detector);
    const service = createService();
    await service.load();

    service.dispose();
    await service.load();

    expect(detector.close).toHaveBeenCalledTimes(1);
    expect(mediapipe.createFromOptions).toHaveBeenCalledTimes(2);
  });
});
