import { describe, it, expect } from 'vitest';
import { FaceCropService } from './face-crop.service';
import { ImageError } from '@/shared/services/image-error.service';
import { isValidCropRect } from '@/shared/utils/crop-invariants';
import type { FaceBox, FramingStyle } from '../types/auto-crop.types';
import type { ImageSize } from '@/shared/types/photo-edit.types';

describe('FaceCropService', () => {
  const service = new FaceCropService();
  const image: ImageSize = { width: 1000, height: 1000 };

  describe('selectPrimaryFace', () => {
    it('liefert null, wenn kein Gesicht erkannt wurde', () => {
      expect(service.selectPrimaryFace([])).toBeNull();
    });

    it('wählt das flächengrößte Gesicht', () => {
      const small: FaceBox = { left: 0, top: 0, width: 40, height: 40 };
      const large: FaceBox = { left: 100, top: 100, width: 120, height: 120 };
      expect(service.selectPrimaryFace([small, large, small])).toBe(large);
    });

    it('übergeht Boxen ohne Fläche', () => {
      const empty: FaceBox = { left: 0, top: 0, width: 0, height: 100 };
      const valid: FaceBox = { left: 10, top: 10, width: 20, height: 20 };
      expect(service.selectPrimaryFace([empty, valid])).toBe(valid);
    });

    it('übergeht Boxen mit nicht endlichen Werten', () => {
      const broken: FaceBox = { left: Number.NaN, top: 0, width: 900, height: 900 };
      const valid: FaceBox = { left: 10, top: 10, width: 20, height: 20 };
      expect(service.selectPrimaryFace([broken, valid])).toBe(valid);
    });

    it('liefert null, wenn alle Boxen unbrauchbar sind', () => {
      expect(service.selectPrimaryFace([{ left: 0, top: 0, width: -5, height: 5 }])).toBeNull();
    });
  });

  describe('computeCrop', () => {
    const face: FaceBox = { left: 450, top: 400, width: 100, height: 120 };

    it('zentriert den Ausschnitt horizontal auf das Gesicht', () => {
      const crop = service.computeCrop(face, image, 3 / 4, 'passport');
      const cropCenterX = crop.left + crop.width / 2;
      const faceCenterX = face.left + face.width / 2;
      expect(Math.abs(cropCenterX - faceCenterX)).toBeLessThanOrEqual(1);
    });

    it('hält das Zielverhältnis Breite/Höhe ein (3:4)', () => {
      const crop = service.computeCrop(face, image, 3 / 4, 'passport');
      expect(crop.width / crop.height).toBeCloseTo(3 / 4, 1);
    });

    it('erzeugt für 1:1 einen quadratischen Ausschnitt', () => {
      const crop = service.computeCrop(face, image, 1, 'passport');
      expect(crop.width).toBe(crop.height);
    });

    it('lässt der lockeren Rahmung mehr Rand (größerer Ausschnitt) als der engen', () => {
      const eng = service.computeCrop(face, image, 3 / 4, 'passport');
      const locker = service.computeCrop(face, image, 3 / 4, 'portrait');
      expect(locker.height).toBeGreaterThan(eng.height);
    });

    it('hält die Augenlinie im oberen Bereich des Ausschnitts', () => {
      const withEyes: FaceBox = { ...face, eyesX: 500, eyesY: 440 };
      const crop = service.computeCrop(withEyes, image, 3 / 4, 'passport');

      // Kein fester Wert mehr: Sobald die Haar-Zugabe greift, rutscht die
      // Augenlinie etwas nach unten. Sie muss aber im oberen Drittel bis zur
      // Mitte bleiben — sonst stimmt die Bildaufteilung nicht.
      const augenAnteil = (440 - crop.top) / crop.height;
      expect(augenAnteil).toBeGreaterThan(0.33);
      expect(augenAnteil).toBeLessThan(0.55);
    });

    it('fällt auf die Gesichtsbox zurück, wenn die Augenlinie außerhalb des Bildes liegt', () => {
      const daneben: FaceBox = { ...face, eyesX: 500, eyesY: 5000 };
      const withoutEyes = service.computeCrop(face, image, 3 / 4, 'passport');

      expect(service.computeCrop(daneben, image, 3 / 4, 'passport').top).toBe(withoutEyes.top);
    });

    it('ignoriert nicht endliche Augenwerte', () => {
      const broken: FaceBox = { ...face, eyesX: Number.NaN, eyesY: Number.NaN };
      const withoutEyes = service.computeCrop(face, image, 3 / 4, 'passport');

      expect(service.computeCrop(broken, image, 3 / 4, 'passport')).toEqual(withoutEyes);
    });

    it('bleibt vollständig innerhalb der Bildgrenzen', () => {
      const crop = service.computeCrop(face, image, 3 / 4, 'portrait');
      expect(crop.left).toBeGreaterThanOrEqual(0);
      expect(crop.top).toBeGreaterThanOrEqual(0);
      expect(crop.left + crop.width).toBeLessThanOrEqual(image.width);
      expect(crop.top + crop.height).toBeLessThanOrEqual(image.height);
    });

    it('passt einen zu großen Rahmen seitenverhältnis-treu ein', () => {
      const largeFace: FaceBox = { left: 100, top: 100, width: 700, height: 800 };
      const crop = service.computeCrop(largeFace, image, 3 / 4, 'portrait');
      expect(crop.width).toBeLessThanOrEqual(image.width);
      expect(crop.height).toBeLessThanOrEqual(image.height);
      expect(crop.width / crop.height).toBeCloseTo(3 / 4, 1);
    });

    it('schiebt einen an den Rand gedrückten Ausschnitt ins Bild', () => {
      const randGesicht: FaceBox = { left: 10, top: 10, width: 100, height: 120 };
      const crop = service.computeCrop(randGesicht, image, 3 / 4, 'passport');
      expect(crop.left).toBeGreaterThanOrEqual(0);
      expect(crop.top).toBeGreaterThanOrEqual(0);
    });

    it('lässt über der Gesichtsbox Luft für die Haare', () => {
      // BlazeFace liefert die Box je nach Aufnahme ab Stirn oder Brauen — die
      // Haare liegen in jedem Fall darüber.
      const crop = service.computeCrop(face, image, 3 / 4, 'passport');

      expect(crop.top).toBeLessThanOrEqual(face.top - 0.9 * face.height);
    });

    it('gibt der lockeren Rahmung noch mehr Luft nach oben', () => {
      const eng = service.computeCrop(face, image, 3 / 4, 'passport');
      const locker = service.computeCrop(face, image, 3 / 4, 'portrait');

      expect(face.top - locker.top).toBeGreaterThan(face.top - eng.top);
    });

    it('schätzt den Scheitel aus Augenlinie und Kinn und lässt darüber Luft', () => {
      // Augen auf halber Kopfhöhe: Abstand Augen–Kinn = Abstand Augen–Scheitel.
      const withEyes: FaceBox = { left: 450, top: 400, width: 100, height: 120, eyesX: 500, eyesY: 470 };
      const scheitel = 470 - (400 + 120 - 470);

      expect(service.computeCrop(withEyes, image, 3 / 4, 'passport').top).toBeLessThan(scheitel);
    });

    it('hält die Luft auch bei tief sitzender Augenlinie ein', () => {
      const tiefeAugen: FaceBox = { ...face, eyesX: 500, eyesY: 500 };
      const crop = service.computeCrop(tiefeAugen, image, 3 / 4, 'passport');

      expect(crop.top).toBeLessThanOrEqual(face.top - 0.9 * face.height);
    });

    it('nutzt am oberen Bildrand alles, was da ist', () => {
      const ganzOben: FaceBox = { left: 450, top: 5, width: 100, height: 120 };

      expect(service.computeCrop(ganzOben, image, 3 / 4, 'passport').top).toBe(0);
    });

    it('richtet auch dann an der Augenlinie aus, wenn der Rahmen verkleinert werden muss', () => {
      // Großes Gesicht in kleinem Bild: der Wunschrahmen passt nicht und wird
      // verkleinert — die Ausrichtung darf dabei nicht verlorengehen.
      const largeFace: FaceBox = { left: 60, top: 80, width: 200, height: 240, eyesX: 160, eyesY: 170 };
      const smallImage: ImageSize = { width: 320, height: 400 };

      const crop = service.computeCrop(largeFace, smallImage, 3 / 4, 'passport');

      // Horizontal weiterhin auf die Augen zentriert — früher landete der
      // verkleinerte Rahmen mittig auf der Gesichtsbox.
      expect(crop.left + crop.width / 2).toBeCloseTo(160, 0);
      // Nach oben so weit, wie das Foto es hergibt.
      expect(crop.top).toBe(0);
    });

    it('liefert ganzzahlige Koordinaten', () => {
      const crop = service.computeCrop(face, image, 3 / 4, 'passport');
      expect(Number.isInteger(crop.left)).toBe(true);
      expect(Number.isInteger(crop.top)).toBe(true);
      expect(Number.isInteger(crop.width)).toBe(true);
      expect(Number.isInteger(crop.height)).toBe(true);
    });

    it.each([
      ['Seitenverhältnis 0', 0],
      ['negatives Seitenverhältnis', -1],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
    ])('lehnt %s als Parameterfehler ab', (_name, ratio) => {
      expect(() => service.computeCrop(face, image, ratio, 'passport')).toThrow(ImageError);
    });

    it('lehnt ein Bild ohne renderbare Fläche ab', () => {
      expect(() => service.computeCrop(face, { width: 0, height: 0 }, 3 / 4, 'passport')).toThrow(ImageError);
    });

    it('lehnt ein Gesicht ohne brauchbare Fläche ab', () => {
      const empty: FaceBox = { left: 10, top: 10, width: 0, height: 0 };
      expect(() => service.computeCrop(empty, image, 3 / 4, 'passport')).toThrow(ImageError);
    });

    // Invariantentest: egal wie smallImage, groß, randständig oder weit
    // außerhalb das Gesicht liegt — der Ausschnitt ist immer gültig.
    it('erzeugt für jede Kombination einen gültigen CropRect', () => {
      const boxen: FaceBox[] = [
        { left: 0, top: 0, width: 1, height: 1 },
        { left: 0, top: 0, width: 2, height: 2 },
        { left: -400, top: -400, width: 200, height: 250 },
        { left: 900, top: 900, width: 300, height: 300 },
        { left: -100, top: -100, width: 5000, height: 5000 },
        { left: 400, top: 400, width: 100, height: 120, eyesX: -50, eyesY: 5000 },
        { left: 400, top: 400, width: 100, height: 120, eyesX: 450, eyesY: 430 },
      ];
      const bilder: ImageSize[] = [
        { width: 1, height: 1 },
        { width: 640, height: 480 },
        { width: 480, height: 640 },
        { width: 1000, height: 1000 },
      ];
      const verhaeltnisse = [3 / 4, 1, 16 / 9, 0.01];
      const stile: FramingStyle[] = ['passport', 'portrait'];

      const faelle = bilder.flatMap((bild) =>
        boxen.flatMap((box) =>
          verhaeltnisse.flatMap((ratio) => stile.map((stil) => ({ bild, box, ratio, stil })))
        )
      );

      for (const { bild, box, ratio, stil } of faelle) {
        expect(isValidCropRect(service.computeCrop(box, bild, ratio, stil), bild)).toBe(true);
      }
    });
  });
});
