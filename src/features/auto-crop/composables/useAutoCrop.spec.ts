import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useAutoCrop } from './useAutoCrop';
import { FaceDetectionService, type FaceDetectionResult } from '../services/face-detection.service';
import { FaceCropService } from '../services/face-crop.service';
import { ImageError } from '@/shared/services/image-error.service';
import type { FaceBox } from '../types/auto-crop.types';
import type { Rotation } from '@/shared/types/photo-edit.types';

/** Erzeugt einen Detektor-Stub mit fest verdrahtetem Ergebnis. */
function stubDetector(result: FaceDetectionResult | Error): FaceDetectionService {
  const detector = new FaceDetectionService();
  vi.spyOn(detector, 'detect').mockImplementation(async () => {
    if (result instanceof Error) {
      throw result;
    }
    return result;
  });
  return detector;
}

/** Detektor-Stub, dessen Antworten der Test einzeln steuert. */
function queuedDetector(antworten: readonly Promise<FaceDetectionResult>[]): FaceDetectionService {
  const detector = new FaceDetectionService();
  let index = 0;
  vi.spyOn(detector, 'detect').mockImplementation(
    () => antworten[index++] ?? Promise.reject(new Error('keine Antwort mehr vorbereitet'))
  );
  return detector;
}

interface Deferred<T> {
  readonly promise: Promise<T>;
  resolve(value: T): void;
  reject(cause: unknown): void;
}

function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => undefined;
  let reject: (cause: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve: (value) => resolve(value), reject: (cause) => reject(cause) };
}

const blob = new Blob([], { type: 'image/jpeg' });
const face: FaceBox = { left: 400, top: 300, width: 120, height: 150 };
const bild = { width: 1000, height: 1000 };
const withFace: FaceDetectionResult = { faces: [face], image: bild };
const withoutFaceCase: FaceDetectionResult = { faces: [], image: bild };

describe('useAutoCrop', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('liefert einen Zuschnitt, wenn ein Gesicht erkannt wird', async () => {
    const { computeCropFor, isDetecting } = useAutoCrop(stubDetector(withFace), new FaceCropService());

    const outcome = await computeCropFor(blob, 3 / 4, 'passport');

    expect(outcome.status).toBe('cropped');
    expect(outcome.status === 'cropped' && outcome.value.width).toBeGreaterThan(0);
    expect(isDetecting.value).toBe(false);
  });

  it('meldet noFace, wenn kein Gesicht erkannt wird — das ist kein Fehler', async () => {
    const { computeCropFor, error } = useAutoCrop(stubDetector(withoutFaceCase), new FaceCropService());

    expect((await computeCropFor(blob, 3 / 4, 'passport')).status).toBe('noFace');
    expect(error.value).toBeNull();
  });

  it('zeigt während der Erkennung isDetecting an', async () => {
    const antwort = deferred<FaceDetectionResult>();
    const { computeCropFor, isDetecting } = useAutoCrop(
      queuedDetector([antwort.promise]),
      new FaceCropService()
    );

    const laufend = computeCropFor(blob, 3 / 4, 'passport');
    expect(isDetecting.value).toBe(true);

    antwort.resolve(withFace);
    await laufend;
    expect(isDetecting.value).toBe(false);
  });

  it('klassifiziert einen Fehler, setzt die Meldung und wirft weiter', async () => {
    const { computeCropFor, error, isDetecting } = useAutoCrop(
      stubDetector(new Error('WASM kaputt')),
      new FaceCropService()
    );

    await expect(computeCropFor(blob, 3 / 4, 'passport')).rejects.toBeInstanceOf(ImageError);
    expect(error.value).not.toBeNull();
    expect(isDetecting.value).toBe(false);
  });

  it('behält die genauere Kategorie eines bereits klassifizierten Fehlers', async () => {
    const { computeCropFor } = useAutoCrop(stubDetector(new ImageError('modelLoad')), new FaceCropService());

    await expect(computeCropFor(blob, 3 / 4, 'passport')).rejects.toMatchObject({ kind: 'modelLoad' });
  });

  it('löscht eine alte Fehlermeldung beim nächsten erfolgreichen Versuch', async () => {
    const detector = new FaceDetectionService();
    vi.spyOn(detector, 'detect')
      .mockRejectedValueOnce(new Error('einmalig kaputt'))
      .mockResolvedValueOnce(withFace);
    const { computeCropFor, error } = useAutoCrop(detector, new FaceCropService());

    await expect(computeCropFor(blob, 3 / 4, 'passport')).rejects.toBeInstanceOf(ImageError);
    expect(error.value).not.toBeNull();

    await computeCropFor(blob, 3 / 4, 'passport');
    expect(error.value).toBeNull();
  });

  it('erganzt bei computeEditFor die Drehung und das Seitenverhältnis', async () => {
    const { computeEditFor } = useAutoCrop(stubDetector(withFace), new FaceCropService());

    const outcome = await computeEditFor(blob, 3 / 4, 'portrait', 0);

    expect(outcome.status).toBe('cropped');
    if (outcome.status === 'cropped') {
      expect(outcome.value.rotation).toBe(0);
      expect(outcome.value.aspectRatio).toBe(3 / 4);
    }
  });

  it('verengt eine unerlaubte Drehung auf 0 Grad', async () => {
    const { computeEditFor } = useAutoCrop(stubDetector(withFace), new FaceCropService());

    const outcome = await computeEditFor(blob, 3 / 4, 'passport', 45 as Rotation);

    expect(outcome.status === 'cropped' && outcome.value.rotation).toBe(0);
  });

  describe('nebenläufige Läufe', () => {
    it('meldet den überholten Lauf als superseded, statt das neuere Ergebnis zu überschreiben', async () => {
      const alt = deferred<FaceDetectionResult>();
      const neu = deferred<FaceDetectionResult>();
      const { computeCropFor } = useAutoCrop(
        queuedDetector([alt.promise, neu.promise]),
        new FaceCropService()
      );

      const ersterLauf = computeCropFor(blob, 3 / 4, 'passport');
      const zweiterLauf = computeCropFor(blob, 3 / 4, 'portrait');

      // Der zweite Lauf ist zuerst fertig, der erste kommt verspätet nach.
      neu.resolve(withFace);
      expect((await zweiterLauf).status).toBe('cropped');
      alt.resolve(withFace);
      expect((await ersterLauf).status).toBe('superseded');
    });

    it('lässt einen überholten Fehlschlag weder Fehler noch Ladeanzeige setzen', async () => {
      const alt = deferred<FaceDetectionResult>();
      const neu = deferred<FaceDetectionResult>();
      const { computeCropFor, error, isDetecting } = useAutoCrop(
        queuedDetector([alt.promise, neu.promise]),
        new FaceCropService()
      );

      const ersterLauf = computeCropFor(blob, 3 / 4, 'passport');
      const zweiterLauf = computeCropFor(blob, 3 / 4, 'portrait');

      neu.resolve(withFace);
      await zweiterLauf;
      alt.reject(new Error('später Fehlschlag'));

      expect((await ersterLauf).status).toBe('superseded');
      expect(error.value).toBeNull();
      expect(isDetecting.value).toBe(false);
    });
  });
});
