import { describe, it, expect } from 'vitest';
import { ImageScalingService, MAX_TARGET_SIZE, MIN_TARGET_SIZE } from './image-scaling.service';
import type { ImageSize } from '@/shared/types/photo-edit.types';

describe('ImageScalingService', () => {
  const service = new ImageScalingService();

  describe('clampZielgroesse', () => {
    it.each([
      [300, 300],
      [100, MIN_TARGET_SIZE],
      [900, MAX_TARGET_SIZE],
      [MIN_TARGET_SIZE, MIN_TARGET_SIZE],
      [MAX_TARGET_SIZE, MAX_TARGET_SIZE],
      [299.6, 300],
      [0, MIN_TARGET_SIZE],
      [-500, MIN_TARGET_SIZE],
    ])('begrenzt %s auf %s', (eingabe, erwartet) => {
      expect(service.clampTargetSize(eingabe)).toBe(erwartet);
    });

    it.each([[Number.NaN], [Number.POSITIVE_INFINITY], [Number.NEGATIVE_INFINITY]])(
      'fällt bei %s auf die Mindestgröße zurück',
      (eingabe) => {
        expect(service.clampTargetSize(eingabe)).toBe(MIN_TARGET_SIZE);
      }
    );
  });

  describe('computeTargetSize', () => {
    it('skaliert ein Querformat an der Breite', () => {
      expect(service.computeTargetSize({ width: 4000, height: 3000 }, 400)).toEqual({
        width: 400,
        height: 300,
      });
    });

    it('skaliert ein Hochformat an der Höhe', () => {
      expect(service.computeTargetSize({ width: 3000, height: 4000 }, 400)).toEqual({
        width: 300,
        height: 400,
      });
    });

    it('hält ein quadratisches Bild quadratisch', () => {
      expect(service.computeTargetSize({ width: 1000, height: 1000 }, 200)).toEqual({
        width: 200,
        height: 200,
      });
    });

    it('rundet die kürzere Seite kaufmännisch', () => {
      expect(service.computeTargetSize({ width: 1000, height: 333 }, 500)).toEqual({
        width: 500,
        height: 167,
      });
    });

    it('skaliert kleinere Bilder nicht hoch', () => {
      expect(service.computeTargetSize({ width: 120, height: 90 }, 500)).toEqual({ width: 120, height: 90 });
    });

    it('lässt ein Bild genau auf der Zielgröße unverändert', () => {
      expect(service.computeTargetSize({ width: 500, height: 250 }, 500)).toEqual({
        width: 500,
        height: 250,
      });
    });

    it('begrenzt die Zielgröße auch hier auf das zulässige Intervall', () => {
      expect(service.computeTargetSize({ width: 4000, height: 4000 }, 9999)).toEqual({
        width: MAX_TARGET_SIZE,
        height: MAX_TARGET_SIZE,
      });
    });

    it('lässt die kürzere Seite nie auf 0 schrumpfen', () => {
      expect(service.computeTargetSize({ width: 10000, height: 1 }, 160).height).toBe(1);
    });

    it('kommt mit einem 0x0-Bild zurecht', () => {
      expect(service.computeTargetSize({ width: 0, height: 0 }, 300)).toEqual({ width: 0, height: 0 });
    });

    it.each([
      ['NaN', { width: Number.NaN, height: Number.NaN }],
      ['Infinity', { width: Number.POSITIVE_INFINITY, height: 100 }],
      ['negative Masse', { width: -800, height: -600 }],
    ])('behandelt %s als leeres Bild, statt NaN weiterzureichen', (_name, original: ImageSize) => {
      const result = service.computeTargetSize(original, 300);

      expect(Number.isFinite(result.width)).toBe(true);
      expect(Number.isFinite(result.height)).toBe(true);
      expect(result.width).toBeGreaterThanOrEqual(0);
      expect(result.height).toBeGreaterThanOrEqual(0);
    });

    // Invariantentest: größere Bilder landen auf der Zielgröße,
    // kleinere bleiben exakt, wie sie sind.
    it('erfüllt die Skalierungs-Invariante für viele Formate', () => {
      const formate: ImageSize[] = [
        { width: 1, height: 1 },
        { width: 4032, height: 3024 },
        { width: 3024, height: 4032 },
        { width: 2000, height: 2000 },
        { width: 640, height: 480 },
        { width: 160, height: 160 },
        { width: 10000, height: 3 },
      ];
      for (const original of formate) {
        for (const targetSize of [MIN_TARGET_SIZE, 240, 400, MAX_TARGET_SIZE]) {
          const result = service.computeTargetSize(original, targetSize);
          const longerSide = Math.max(original.width, original.height);
          if (longerSide > targetSize) {
            expect(Math.max(result.width, result.height)).toBeLessThanOrEqual(targetSize);
          } else {
            expect(result).toEqual(original);
          }
        }
      }
    });
  });

  describe('toBase64Payload', () => {
    it('entfernt den Data-URL-Präfix', () => {
      expect(service.toBase64Payload('data:image/jpeg;base64,AAAB')).toBe('AAAB');
    });

    it('lässt reine Base64-Daten unverändert', () => {
      expect(service.toBase64Payload('AAAB')).toBe('AAAB');
    });

    it('liefert bei leerer Eingabe einen leeren String', () => {
      expect(service.toBase64Payload('')).toBe('');
    });

    it('liefert bei leerer Nutzlast einen leeren String', () => {
      expect(service.toBase64Payload('data:image/jpeg;base64,')).toBe('');
    });

    it('trennt nur am ersten Komma, damit die Nutzdaten vollständig bleiben', () => {
      expect(service.toBase64Payload('data:image/jpeg;base64,AA,BB')).toBe('AA,BB');
    });
  });
});
