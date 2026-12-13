import { describe, it, expect } from 'vitest';
import { applyPixelAdjustments } from './image-pixels';
import { createPhotoEdit, type ImageSize } from '@/shared/types/photo-edit.types';

/** Einfarbige Fläche in der gewünschten Größe. */
function solidImage(size: ImageSize, red: number, green: number, blue: number): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(size.width * size.height * 4);
  for (let index = 0; index < pixels.length; index += 4) {
    pixels[index] = red;
    pixels[index + 1] = green;
    pixels[index + 2] = blue;
    pixels[index + 3] = 255;
  }
  return pixels;
}

const size1x1: ImageSize = { width: 1, height: 1 };

describe('applyPixelAdjustments', () => {
  it('lässt die Pixel bei Standardwerten unverändert', () => {
    const pixels = solidImage(size1x1, 120, 130, 140);

    applyPixelAdjustments(pixels, size1x1, createPhotoEdit());

    expect(Array.from(pixels)).toEqual([120, 130, 140, 255]);
  });

  it('tut nichts, wenn Datenlänge und Masse nicht zusammenpassen', () => {
    const pixels = solidImage(size1x1, 120, 130, 140);

    applyPixelAdjustments(pixels, { width: 5, height: 5 }, createPhotoEdit({ temperature: 100 }));

    expect(Array.from(pixels)).toEqual([120, 130, 140, 255]);
  });

  it('kommt mit leeren Daten zurecht', () => {
    expect(() =>
      applyPixelAdjustments(
        new Uint8ClampedArray(0),
        { width: 0, height: 0 },
        createPhotoEdit({ temperature: 50 })
      )
    ).not.toThrow();
  });
});

describe('applyPixelAdjustments Farbtemperatur', () => {
  it('wärmt das Bild auf: mehr Rot, weniger Blau', () => {
    const pixels = solidImage(size1x1, 100, 100, 100);

    applyPixelAdjustments(pixels, size1x1, createPhotoEdit({ temperature: 100 }));

    expect(pixels[0]).toBeGreaterThan(100);
    expect(pixels[2]).toBeLessThan(100);
  });

  it('kühlt das Bild ab: weniger Rot, mehr Blau', () => {
    const pixels = solidImage(size1x1, 100, 100, 100);

    applyPixelAdjustments(pixels, size1x1, createPhotoEdit({ temperature: -100 }));

    expect(pixels[0]).toBeLessThan(100);
    expect(pixels[2]).toBeGreaterThan(100);
  });

  it('lässt Grün und Alpha unberührt', () => {
    const pixels = solidImage(size1x1, 100, 140, 100);

    applyPixelAdjustments(pixels, size1x1, createPhotoEdit({ temperature: 80 }));

    expect(pixels[1]).toBe(140);
    expect(pixels[3]).toBe(255);
  });

  it('bleibt im gültigen Bytebereich', () => {
    const pixels = solidImage(size1x1, 250, 250, 5);

    applyPixelAdjustments(pixels, size1x1, createPhotoEdit({ temperature: 100 }));

    expect(pixels[0]).toBeLessThanOrEqual(255);
    expect(pixels[2]).toBeGreaterThanOrEqual(0);
  });
});

describe('applyPixelAdjustments Robustheit', () => {
  it('erzeugt weder NaN noch Werte außerhalb 0..255', () => {
    const size: ImageSize = { width: 3, height: 3 };
    const pixels = solidImage(size, 250, 128, 5);

    applyPixelAdjustments(pixels, size, createPhotoEdit({ temperature: 100 }));

    expect(Array.from(pixels).every((value) => Number.isFinite(value) && value >= 0 && value <= 255)).toBe(
      true
    );
  });

  it('wirkt bei stärkerem Reglerwert deutlicher', () => {
    const weak = solidImage(size1x1, 100, 100, 100);
    const strong = solidImage(size1x1, 100, 100, 100);

    applyPixelAdjustments(weak, size1x1, createPhotoEdit({ temperature: 20 }));
    applyPixelAdjustments(strong, size1x1, createPhotoEdit({ temperature: 100 }));

    expect(strong[0]).toBeGreaterThan(weak[0] ?? 0);
  });
});
