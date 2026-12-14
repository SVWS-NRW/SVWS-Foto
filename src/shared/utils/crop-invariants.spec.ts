import { describe, it, expect } from 'vitest';
import {
  clampCropRect,
  isRenderableSize,
  isValidAspectRatio,
  isValidCropRect,
  isValidSize,
  normalizeRotation,
} from '@/shared/utils/crop-invariants';
import { ImageError } from '@/shared/services/image-error.service';
import type { CropRect, ImageSize } from '@/shared/types/photo-edit.types';

describe('isValidSize', () => {
  it.each([
    [{ width: 0, height: 0 }, true],
    [{ width: 640, height: 480 }, true],
    [{ width: -1, height: 10 }, false],
    [{ width: Number.NaN, height: 10 }, false],
    [{ width: 10, height: Number.POSITIVE_INFINITY }, false],
  ])('bewertet %j als %s', (size, expected) => {
    expect(isValidSize(size)).toBe(expected);
  });
});

describe('isRenderableSize', () => {
  it.each([
    [{ width: 1, height: 1 }, true],
    [{ width: 0, height: 5 }, false],
    [{ width: 0.5, height: 5 }, false],
    [{ width: Number.NaN, height: 5 }, false],
  ])('bewertet %j als %s', (size, expected) => {
    expect(isRenderableSize(size)).toBe(expected);
  });
});

describe('isValidAspectRatio', () => {
  it.each([
    [3 / 4, true],
    [1, true],
    [0, false],
    [-1, false],
    [Number.NaN, false],
    [Number.POSITIVE_INFINITY, false],
  ])('bewertet %s als %s', (ratio, expected) => {
    expect(isValidAspectRatio(ratio)).toBe(expected);
  });
});

describe('normalizeRotation', () => {
  it.each([
    [0, 0],
    [90, 90],
    [180, 180],
    [270, 270],
  ])('lässt die erlaubte Drehung %i unverändert', (input, expected) => {
    expect(normalizeRotation(input)).toBe(expected);
  });

  it.each([[45], [360], [-90], [Number.NaN], [Number.POSITIVE_INFINITY]])(
    'fällt bei %s auf 0 Grad zurück',
    (input) => {
      expect(normalizeRotation(input)).toBe(0);
    }
  );
});

describe('isValidCropRect', () => {
  const bounds: ImageSize = { width: 200, height: 150 };

  it('erkennt ein gültiges Rechteck', () => {
    expect(isValidCropRect({ left: 0, top: 0, width: 200, height: 150 }, bounds)).toBe(true);
  });

  it.each([
    ['negatives left', { left: -1, top: 0, width: 10, height: 10 }],
    ['Breite 0', { left: 0, top: 0, width: 0, height: 10 }],
    ['überstehend', { left: 195, top: 0, width: 10, height: 10 }],
    ['nicht ganzzahlig', { left: 0.5, top: 0, width: 10, height: 10 }],
    ['NaN', { left: Number.NaN, top: 0, width: 10, height: 10 }],
  ])('verwirft %s', (_name, crop) => {
    expect(isValidCropRect(crop, bounds)).toBe(false);
  });

  it('verwirft jedes Rechteck, wenn das Bild nicht renderbar ist', () => {
    expect(isValidCropRect({ left: 0, top: 0, width: 1, height: 1 }, { width: 0, height: 0 })).toBe(false);
  });
});

describe('clampCropRect', () => {
  const bounds: ImageSize = { width: 200, height: 150 };

  it('lässt ein passendes Rechteck unverändert', () => {
    expect(clampCropRect({ left: 10, top: 20, width: 100, height: 80 }, bounds)).toEqual({
      left: 10,
      top: 20,
      width: 100,
      height: 80,
    });
  });

  it('nutzt bei nicht endlichen Werten den größtmöglichen Ausschnitt', () => {
    expect(
      clampCropRect({ left: Number.NaN, top: Number.NaN, width: Number.NaN, height: Number.NaN }, bounds)
    ).toEqual({ left: 0, top: 0, width: 200, height: 150 });
  });

  it('wirft einen Parameterfehler, wenn das Bild keine Fläche hat', () => {
    expect(() => clampCropRect({ left: 0, top: 0, width: 10, height: 10 }, { width: 0, height: 0 })).toThrow(
      ImageError
    );
  });

  // Invariantentest: für beliebige, auch unsinnige Eingaben muss immer
  // ein gültiges Rechteck herauskommen.
  const werte = [-1000, -1, -0.4, 0, 0.6, 1, 99.5, 200, 5000, Number.NaN, Number.POSITIVE_INFINITY];
  const images: ImageSize[] = [
    { width: 1, height: 1 },
    { width: 200, height: 150 },
    { width: 1920, height: 1080 },
  ];

  it('erfüllt für jede Eingabe die CropRect-Invariante', () => {
    for (const image of images) {
      for (const left of werte) {
        for (const width of werte) {
          const crop: CropRect = { left, top: left, width, height: width };
          expect(isValidCropRect(clampCropRect(crop, image), image)).toBe(true);
        }
      }
    }
  });
});
