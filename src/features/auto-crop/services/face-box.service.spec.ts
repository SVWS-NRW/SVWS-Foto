import { describe, it, expect } from 'vitest';
import { FaceBoxService } from './face-box.service';
import type { ImageSize } from '@/shared/types/photo-edit.types';

describe('FaceBoxService.buildFaceBox', () => {
  const service = new FaceBoxService();
  const image: ImageSize = { width: 800, height: 600 };
  const box = { left: 100, top: 80, width: 200, height: 240 };

  it('übernimmt die Pixel-Box unverändert', () => {
    expect(service.buildFaceBox(box, null, image)).toMatchObject(box);
  });

  it('setzt keine Augen-Felder, wenn keine Landmarks vorliegen', () => {
    const result = service.buildFaceBox(box, null, image);

    expect(result?.eyesX).toBeUndefined();
    expect(result?.eyesY).toBeUndefined();
  });

  it('rechnet normalisierte Augen-Landmarks in Pixel um (Mittelpunkt)', () => {
    const eyes = { firstX: 0.4, firstY: 0.3, secondX: 0.6, secondY: 0.3 };

    const result = service.buildFaceBox(box, eyes, image);

    expect(result?.eyesX).toBeCloseTo(0.5 * image.width); // 400
    expect(result?.eyesY).toBeCloseTo(0.3 * image.height); // 180
  });

  it('ist von der Reihenfolge der beiden Augen unabhängig (nur der Mittelpunkt zählt)', () => {
    const links = { firstX: 0.4, firstY: 0.28, secondX: 0.6, secondY: 0.32 };
    const rechts = { firstX: 0.6, firstY: 0.32, secondX: 0.4, secondY: 0.28 };

    expect(service.buildFaceBox(box, links, image)).toEqual(service.buildFaceBox(box, rechts, image));
  });

  it('übernimmt Augen außerhalb von [0..1] als Rohdaten (das Einpassen macht die Geometrie)', () => {
    const eyes = { firstX: -0.1, firstY: 0.5, secondX: 0.1, secondY: 0.5 };

    expect(service.buildFaceBox(box, eyes, image)?.eyesX).toBeCloseTo(0);
  });

  it('ignoriert nicht endliche Augenwerte, behält aber die Box', () => {
    const eyes = { firstX: Number.NaN, firstY: 0.3, secondX: 0.6, secondY: 0.3 };

    const result = service.buildFaceBox(box, eyes, image);

    expect(result).toMatchObject(box);
    expect(result?.eyesX).toBeUndefined();
  });

  it.each([
    ['Breite 0', { left: 0, top: 0, width: 0, height: 10 }],
    ['negative Höhe', { left: 0, top: 0, width: 10, height: -10 }],
    ['NaN', { left: Number.NaN, top: 0, width: 10, height: 10 }],
    ['Infinity', { left: 0, top: 0, width: Number.POSITIVE_INFINITY, height: 10 }],
  ])('verwirft eine Box mit %s', (_name, broken) => {
    expect(service.buildFaceBox(broken, null, image)).toBeNull();
  });

  it('behält eine Box, die über den Bildrand hinausragt (reine Daten)', () => {
    const overhanging = { left: -50, top: -50, width: 200, height: 200 };

    expect(service.buildFaceBox(overhanging, null, image)).toMatchObject(overhanging);
  });
});

describe('FaceBoxService.fromDetection', () => {
  const service = new FaceBoxService();
  const image: ImageSize = { width: 800, height: 600 };
  const boundingBox = { originX: 100, originY: 80, width: 200, height: 240 };

  it('übernimmt Box, Augen und Punktwert der Detektion', () => {
    const faces = service.fromDetection(
      {
        boundingBox,
        keypoints: [
          { x: 0.4, y: 0.3 },
          { x: 0.6, y: 0.3 },
        ],
        categories: [{ score: 0.9 }],
      },
      image
    );

    expect(faces).toHaveLength(1);
    expect(faces[0]).toMatchObject({ left: 100, top: 80, width: 200, height: 240, score: 0.9 });
    expect(faces[0]?.eyesX).toBeCloseTo(400);
    expect(faces[0]?.eyesY).toBeCloseTo(180);
  });

  it('liefert ohne Box kein Gesicht', () => {
    expect(service.fromDetection({ keypoints: [] }, image)).toEqual([]);
  });

  it('verwirft eine unbrauchbare Box', () => {
    expect(
      service.fromDetection({ boundingBox: { ...boundingBox, width: 0 }, keypoints: [] }, image)
    ).toEqual([]);
  });

  it('lässt die Augen weg, wenn nur ein Landmark vorliegt', () => {
    const faces = service.fromDetection({ boundingBox, keypoints: [{ x: 0.4, y: 0.3 }] }, image);

    expect(faces[0]?.eyesX).toBeUndefined();
    expect(faces[0]?.score).toBeUndefined();
  });
});
