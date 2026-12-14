import { describe, it, expect } from 'vitest';
import { ref } from 'vue';
import { usePhotoEditor } from './usePhotoEditor';
import {
  ADJUSTMENT_MAX,
  ADJUSTMENT_MIN,
  DEFAULT_ASPECT_RATIO,
  FINE_ROTATION_LIMIT,
  createPhotoEdit,
  type CropRect,
  type Rotation,
} from '@/shared/types/photo-edit.types';

const crop: CropRect = { left: 10, top: 20, width: 300, height: 400 };

function start(targetSize = 500) {
  return usePhotoEditor(ref(targetSize));
}

describe('usePhotoEditor.open', () => {
  it('startet ohne Vorgabe im Urzustand', () => {
    const editor = start();

    editor.open(null);

    expect(editor.edit.value).toMatchObject({
      rotation: 0,
      fineRotation: 0,
      aspectRatio: DEFAULT_ASPECT_RATIO,
      brightness: 0,
      contrast: 0,
      saturation: 0,
      temperature: 0,
    });
    expect(editor.isDirty.value).toBe(false);
  });

  it('übernimmt eine vorhandene Bearbeitung vollständig', () => {
    const editor = start();
    const initial = createPhotoEdit({
      rotation: 180,
      crop,
      aspectRatio: 1,
      brightness: 25,
      temperature: -10,
    });

    editor.open(initial);

    expect(editor.edit.value).toEqual(initial);
    expect(editor.isDirty.value).toBe(false);
  });

  it('verengt unbrauchbare Vorgaben auf ihre Wertebereiche', () => {
    const editor = start();

    editor.open(
      createPhotoEdit({
        rotation: 45 as Rotation,
        fineRotation: 90,
        aspectRatio: Number.NaN,
        brightness: 500,
        contrast: Number.NaN,
      })
    );

    expect(editor.edit.value.rotation).toBe(0);
    expect(editor.edit.value.fineRotation).toBe(FINE_ROTATION_LIMIT);
    expect(editor.edit.value.aspectRatio).toBe(DEFAULT_ASPECT_RATIO);
    expect(editor.edit.value.brightness).toBe(ADJUSTMENT_MAX);
    expect(editor.edit.value.contrast).toBe(0);
  });

  it('verwirft die Historie des vorigen Fotos', () => {
    const editor = start();
    editor.open(null);
    editor.setAdjustment('brightness', 10);
    expect(editor.canUndo.value).toBe(true);

    editor.open(null);

    expect(editor.canUndo.value).toBe(false);
  });
});

describe('usePhotoEditor Bildkorrekturen', () => {
  it('setzt einen Regler und meldet die Bearbeitung als verändert', () => {
    const editor = start();
    editor.open(null);

    editor.setAdjustment('contrast', 30);

    expect(editor.edit.value.contrast).toBe(30);
    expect(editor.isDirty.value).toBe(true);
  });

  it.each([
    ['brightness', 999, ADJUSTMENT_MAX],
    ['contrast', -999, ADJUSTMENT_MIN],
    ['saturation', Number.NaN, 0],
    ['temperature', Number.POSITIVE_INFINITY, 0],
  ] as const)('begrenzt %s von %s auf %s', (name, eingabe, erwartet) => {
    const editor = start();
    editor.open(null);

    editor.setAdjustment(name, eingabe);

    expect(editor.edit.value[name]).toBe(erwartet);
  });

  it('setzt nur die Korrekturen zurück, nicht Zuschnitt und Drehung', () => {
    const editor = start();
    editor.open(createPhotoEdit({ rotation: 90, crop, brightness: 40, temperature: -20 }));

    editor.resetAdjustments();

    expect(editor.edit.value.brightness).toBe(0);
    expect(editor.edit.value.temperature).toBe(0);
    expect(editor.edit.value.rotation).toBe(90);
    expect(editor.edit.value.crop).toEqual(crop);
  });
});

describe('usePhotoEditor Drehung', () => {
  it('dreht in 90-Grad-Schritten im Kreis', () => {
    const editor = start();
    editor.open(null);
    const schritte: Rotation[] = [];

    for (let index = 0; index < 4; index += 1) {
      editor.rotateQuarter();
      schritte.push(editor.edit.value.rotation);
    }

    expect(schritte).toEqual([90, 180, 270, 0]);
  });

  it('verwirft den Zuschnitt beim Drehen (anderer Pixelraum)', () => {
    const editor = start();
    editor.open(createPhotoEdit({ crop }));

    editor.rotateQuarter();

    expect(Number.isFinite(editor.edit.value.crop.width)).toBe(false);
  });

  it('addiert die Feinrotation und begrenzt sie', () => {
    const editor = start();
    editor.open(null);

    editor.nudgeFineRotation(5);
    editor.nudgeFineRotation(1);
    expect(editor.edit.value.fineRotation).toBe(6);

    editor.nudgeFineRotation(50);
    expect(editor.edit.value.fineRotation).toBe(FINE_ROTATION_LIMIT);
  });

  it('lässt die grobe Drehung von der Feinrotation unberührt', () => {
    const editor = start();
    editor.open(createPhotoEdit({ rotation: 270 }));

    editor.nudgeFineRotation(-3);

    expect(editor.edit.value.rotation).toBe(270);
    expect(editor.edit.value.fineRotation).toBe(-3);
  });
});

describe('usePhotoEditor Zuschnitt und Warnung', () => {
  it('übernimmt den Zuschnitt und meldet die längere Seite', () => {
    const editor = start();
    editor.open(null);

    editor.setCrop(crop);

    expect(editor.edit.value.crop).toEqual(crop);
    expect(editor.outputLongerSide.value).toBe(400);
  });

  it('ignoriert eine Wiederholung desselben Zuschnitts', () => {
    const editor = start();
    editor.open(null);
    editor.setCrop(crop);

    editor.setCrop({ ...crop });

    expect(editor.canUndo.value).toBe(true);
    editor.undo();
    expect(Number.isFinite(editor.edit.value.crop.width)).toBe(false);
  });

  it('warnt, wenn der Ausschnitt kleiner als die Zielgröße ist', () => {
    const editor = start(500);
    editor.open(null);

    editor.setCrop({ left: 0, top: 0, width: 200, height: 260 });

    expect(editor.isBelowTarget.value).toBe(true);
  });

  it('warnt nicht bei ausreichender Auflösung', () => {
    const editor = start(500);
    editor.open(null);

    editor.setCrop({ left: 0, top: 0, width: 600, height: 800 });

    expect(editor.isBelowTarget.value).toBe(false);
  });
});

describe('usePhotoEditor Undo/Redo und Reset', () => {
  it('nimmt eine Änderung zurück und stellt sie wieder her', () => {
    const editor = start();
    editor.open(null);
    editor.setAdjustment('brightness', 20);
    editor.setAdjustment('contrast', 30);

    editor.undo();
    expect(editor.edit.value.contrast).toBe(0);
    expect(editor.edit.value.brightness).toBe(20);

    editor.redo();
    expect(editor.edit.value.contrast).toBe(30);
  });

  it('fasst aufeinanderfolgende Schritte desselben Reglers zu einem zusammen', () => {
    const editor = start();
    editor.open(null);
    editor.setAdjustment('brightness', 10);
    editor.setAdjustment('brightness', 20);
    editor.setAdjustment('brightness', 30);

    editor.undo();

    expect(editor.edit.value.brightness).toBe(0);
    expect(editor.canUndo.value).toBe(false);
  });

  it('verwirft den Redo-Zweig, sobald nach einem Undo neu geändert wird', () => {
    const editor = start();
    editor.open(null);
    editor.setAdjustment('brightness', 20);
    editor.setAdjustment('contrast', 30);
    editor.undo();

    editor.setAdjustment('saturation', 15);

    expect(editor.canRedo.value).toBe(false);
    expect(editor.edit.value.contrast).toBe(0);
    expect(editor.edit.value.saturation).toBe(15);
  });

  it('setzt das Bild auf den Zustand beim Öffnen zurück', () => {
    const editor = start();
    const initial = createPhotoEdit({ rotation: 90, crop, brightness: 10 });
    editor.open(initial);
    editor.setAdjustment('brightness', 80);
    editor.rotateQuarter();

    editor.resetAll();

    expect(editor.edit.value).toEqual(initial);
    expect(editor.isDirty.value).toBe(false);
  });

  it('macht auch das Zurücksetzen rückgängig', () => {
    const editor = start();
    editor.open(null);
    editor.setAdjustment('brightness', 40);

    editor.resetAll();
    expect(editor.edit.value.brightness).toBe(0);

    editor.undo();
    expect(editor.edit.value.brightness).toBe(40);
  });

  it('tut nichts, wenn es nichts zurückzunehmen gibt', () => {
    const editor = start();
    editor.open(null);

    editor.undo();
    editor.redo();

    expect(editor.edit.value).toEqual(createPhotoEdit());
  });
});
