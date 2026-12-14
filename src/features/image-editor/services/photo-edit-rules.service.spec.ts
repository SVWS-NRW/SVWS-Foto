import { describe, it, expect } from 'vitest';
import { PhotoEditRulesService } from './photo-edit-rules.service';
import {
  ADJUSTMENT_MAX,
  createPhotoEdit,
  DEFAULT_ASPECT_RATIO,
  type PhotoEdit,
} from '@/shared/types/photo-edit.types';

const rules = new PhotoEditRulesService();
const crop = { left: 10, top: 20, width: 300, height: 400 };

describe('PhotoEditRulesService.sanitize', () => {
  it('lässt eine gültige Bearbeitung unverändert', () => {
    const edit = createPhotoEdit({ rotation: 90, crop, aspectRatio: 1, brightness: 25 });

    expect(rules.sanitize(edit)).toEqual(edit);
  });

  it('fällt bei unbrauchbarem Seitenverhältnis auf die Vorgabe zurück', () => {
    const edit = { ...createPhotoEdit(), aspectRatio: Number.NaN };

    expect(rules.sanitize(edit).aspectRatio).toBe(DEFAULT_ASPECT_RATIO);
  });

  it('verengt Drehung und Korrekturen auf ihre Wertebereiche', () => {
    const edit = {
      ...createPhotoEdit(),
      rotation: 450,
      brightness: 999,
      contrast: Number.NaN,
    } as unknown as PhotoEdit;

    const result = rules.sanitize(edit);

    expect(result.rotation).toBe(0);
    expect(result.brightness).toBe(ADJUSTMENT_MAX);
    expect(result.contrast).toBe(0);
  });
});

describe('PhotoEditRulesService.sameEdit', () => {
  it('erkennt feldweise gleiche Bearbeitungen', () => {
    expect(rules.sameEdit(createPhotoEdit({ crop }), createPhotoEdit({ crop: { ...crop } }))).toBe(true);
  });

  it.each([
    ['Drehung', { rotation: 90 as const }],
    ['Feinrotation', { fineRotation: 2 }],
    ['Seitenverhältnis', { aspectRatio: 1 }],
    ['Helligkeit', { brightness: 5 }],
    ['Kontrast', { contrast: 5 }],
    ['Sättigung', { saturation: 5 }],
    ['Farbtemperatur', { temperature: 5 }],
    ['Zuschnitt', { crop }],
  ])('unterscheidet eine abweichende %s', (_name, patch) => {
    expect(rules.sameEdit(createPhotoEdit(), createPhotoEdit(patch))).toBe(false);
  });
});
