import { describe, it, expect } from 'vitest';
import { CropService } from './crop.service';
import { isValidCropRect } from '@/shared/utils/crop-invariants';
import { ImageError } from '@/shared/services/image-error.service';
import type { CropRect, ImageSize, Rotation } from '@/shared/types/photo-edit.types';

const service = new CropService();
const crop = (overrides: Partial<CropRect> = {}): CropRect => ({
  left: 0,
  top: 0,
  width: 100,
  height: 100,
  ...overrides,
});

describe('CropService.rotatedSize', () => {
  it.each([
    [0, { width: 400, height: 300 }],
    [180, { width: 400, height: 300 }],
    [90, { width: 300, height: 400 }],
    [270, { width: 300, height: 400 }],
  ] as const)('vertauscht die Masse bei %i Grad korrekt', (rotation, expected) => {
    expect(service.rotatedSize({ width: 400, height: 300 }, rotation)).toEqual(expected);
  });

  it('behandelt eine unerlaubte Drehung wie 0 Grad', () => {
    expect(service.rotatedSize({ width: 400, height: 300 }, 45 as Rotation)).toEqual({
      width: 400,
      height: 300,
    });
  });

  it('hält die Fläche über alle vier Drehungen konstant', () => {
    const source: ImageSize = { width: 640, height: 480 };
    for (const rotation of [0, 90, 180, 270] as const) {
      const rotated = service.rotatedSize(source, rotation);
      expect(rotated.width * rotated.height).toBe(source.width * source.height);
    }
  });
});

describe('CropService.clampCrop', () => {
  const bounds = { width: 200, height: 150 };

  it('lässt ein passendes Rechteck unverändert', () => {
    expect(service.clampCrop(crop({ left: 10, top: 20, width: 100, height: 80 }), bounds)).toEqual({
      left: 10,
      top: 20,
      width: 100,
      height: 80,
    });
  });

  it('zieht negative Koordinaten auf den Nullpunkt', () => {
    expect(service.clampCrop(crop({ left: -50, top: -50 }), bounds)).toMatchObject({ left: 0, top: 0 });
  });

  it('kürzt ein überstehendes Rechteck auf die Bildgrenzen', () => {
    const result = service.clampCrop(crop({ left: 180, top: 130, width: 100, height: 100 }), bounds);

    expect(result.left + result.width).toBeLessThanOrEqual(bounds.width);
    expect(result.top + result.height).toBeLessThanOrEqual(bounds.height);
  });

  it('liefert nie Breite/Höhe 0', () => {
    const result = service.clampCrop(crop({ width: 0, height: 0 }), bounds);

    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
  });

  it('liefert nie negative Breite/Höhe', () => {
    const result = service.clampCrop(crop({ left: 10, top: 10, width: -500, height: -500 }), bounds);

    expect(result.width).toBeGreaterThanOrEqual(1);
    expect(result.height).toBeGreaterThanOrEqual(1);
  });

  it('begrenzt einen Crop, der größer als das Bild ist, auf das Bild', () => {
    expect(service.clampCrop(crop({ width: 99999, height: 99999 }), bounds)).toEqual({
      left: 0,
      top: 0,
      width: 200,
      height: 150,
    });
  });

  it('schiebt einen vollständig außerhalb liegenden Crop ins Bild', () => {
    const result = service.clampCrop(crop({ left: 5000, top: 5000, width: 50, height: 50 }), bounds);

    expect(isValidCropRect(result, bounds)).toBe(true);
  });

  it('wirft einen Parameterfehler bei einem Bild ohne Fläche', () => {
    expect(() => service.clampCrop(crop(), { width: 0, height: 0 })).toThrow(ImageError);
  });

  // Invariantentest: das Ergebnis erfüllt für beliebige Eingaben
  // left >= 0, top >= 0, width/height >= 1 und liegt vollständig im Bild.
  it('erfüllt für beliebige Eingaben die CropRect-Invariante', () => {
    const werte = [-9999, -1, 0, 0.49, 1, 149.5, 200, 100000, Number.NaN, Number.POSITIVE_INFINITY];
    for (const left of werte) {
      for (const width of werte) {
        const result = service.clampCrop({ left, top: left, width, height: width }, bounds);
        expect(isValidCropRect(result, bounds)).toBe(true);
      }
    }
  });
});

describe('CropService Warnung', () => {
  it('meldet die längere Seite des Zuschnitts', () => {
    expect(service.outputLongerSide(crop({ width: 320, height: 480 }))).toBe(480);
  });

  it('meldet 0, wenn die Masse (noch) unbrauchbar sind', () => {
    expect(service.outputLongerSide(crop({ width: Number.NaN, height: Number.NaN }))).toBe(0);
  });

  it('warnt, wenn der Zuschnitt kleiner als die Zielgröße ist', () => {
    expect(service.isBelowTarget(crop({ width: 200, height: 260 }), 500)).toBe(true);
  });

  it('warnt nicht, wenn der Zuschnitt groß genug ist', () => {
    expect(service.isBelowTarget(crop({ width: 600, height: 800 }), 500)).toBe(false);
  });

  it('warnt nicht bei einer unbrauchbaren Zielgröße', () => {
    expect(service.isBelowTarget(crop({ width: 10, height: 10 }), Number.NaN)).toBe(false);
  });
});

describe('CropService.outputScale', () => {
  it('skaliert nicht, wenn keine Obergrenze gesetzt ist', () => {
    expect(service.outputScale(crop({ width: 4000, height: 3000 }))).toBe(1);
  });

  it('skaliert kleinere Ausschnitte nicht hoch', () => {
    expect(service.outputScale(crop({ width: 100, height: 80 }), 500)).toBe(1);
  });

  it('begrenzt die längere Seite auf die Obergrenze', () => {
    expect(service.outputScale(crop({ width: 2000, height: 1000 }), 500)).toBeCloseTo(0.25);
  });

  it.each([[Number.NaN], [Number.POSITIVE_INFINITY], [0], [-10]])(
    'ignoriert die unbrauchbare Obergrenze %s',
    (maxSize) => {
      expect(service.outputScale(crop({ width: 2000, height: 1000 }), maxSize)).toBe(1);
    }
  );
});

describe('CropService.coverScale', () => {
  const rect = crop({ width: 300, height: 400 });

  it('verlangt ohne Feinrotation keine Vergrößerung', () => {
    expect(service.coverScale(rect, 0)).toBe(1);
  });

  it('verlangt bei Feinrotation eine Vergrößerung', () => {
    expect(service.coverScale(rect, 5)).toBeGreaterThan(1);
  });

  it('ist symmetrisch zur Drehrichtung', () => {
    expect(service.coverScale(rect, -7)).toBeCloseTo(service.coverScale(rect, 7));
  });

  it('wächst mit dem Winkel', () => {
    expect(service.coverScale(rect, 10)).toBeGreaterThan(service.coverScale(rect, 2));
  });

  it.each([[Number.NaN], [Number.POSITIVE_INFINITY]])('liefert bei %s den Faktor 1', (winkel) => {
    expect(service.coverScale(rect, winkel)).toBe(1);
  });

  it('deckt ein quadratisches Rechteck bei 45 Grad mit Wurzel 2 ab (auf 15 Grad begrenzt)', () => {
    // Der Wertebereich der Feinrotation deckelt bei 15 Grad — der Faktor bleibt moderat.
    expect(service.coverScale(crop({ width: 100, height: 100 }), 45)).toBeLessThan(1.3);
  });
});
