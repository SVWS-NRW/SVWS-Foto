import { describe, it, expect } from 'vitest';
import { chooseUprightRotation, type UprightCandidate } from './upright-rotation';
import type { FaceBox } from '../types/auto-crop.types';
import type { Rotation } from '@/shared/types/photo-edit.types';

/** Hochkant gedrehtes Prüfbild (aus 512x384 wird 384x512). */
const HOCHKANT = { width: 384, height: 512 };

/** Gesicht mit den Größenverhältnissen echter Passbilder (rund 30 % der Höhe). */
function face(score: number, hoehe = 0.3 * HOCHKANT.height): FaceBox {
  return { left: 100, top: 80, width: hoehe * 0.75, height: hoehe, score };
}

function kandidat(rotation: Rotation, faces: FaceBox[]): UprightCandidate {
  return { rotation, image: HOCHKANT, faces };
}

describe('chooseUprightRotation', () => {
  it('wählt die Drehung mit dem höchsten Punktwert', () => {
    // Gemessene Größenordnung: aufrecht 0,95-0,98, kopfüber 0,53-0,74.
    const kandidaten = [kandidat(90, [face(0.64)]), kandidat(270, [face(0.98)])];

    expect(chooseUprightRotation(kandidaten)).toBe(270);
  });

  it('wählt ebenso die andere Richtung', () => {
    const kandidaten = [kandidat(90, [face(0.96)]), kandidat(270, [face(0.58)])];

    expect(chooseUprightRotation(kandidaten)).toBe(90);
  });

  it('lässt ein Querformat mit aufrechtem Gesicht ungedreht', () => {
    // Ein breiter Ausschnitt mit stehender Person ist kein falsch gehaltenes Foto.
    const kandidaten = [kandidat(0, [face(0.97)]), kandidat(90, [face(0.7)]), kandidat(270, [face(0.62)])];

    expect(chooseUprightRotation(kandidaten)).toBe(0);
  });

  it('entscheidet sich NICHT bei einem Patt', () => {
    // Gemessener Mindestvorsprung des richtigen Kandidaten: 0,042.
    const kandidaten = [kandidat(90, [face(0.9)]), kandidat(270, [face(0.89)])];

    expect(chooseUprightRotation(kandidaten)).toBeNull();
  });

  it('lässt den knappsten gemessenen Fall noch durch', () => {
    const kandidaten = [kandidat(90, [face(0.902)]), kandidat(270, [face(0.86)])];

    expect(chooseUprightRotation(kandidaten)).toBe(90);
  });

  it('entscheidet sich nicht, wenn nirgends ein Gesicht auftaucht', () => {
    expect(chooseUprightRotation([kandidat(90, []), kandidat(270, [])])).toBeNull();
  });

  it('verwirft zu kleine Treffer als Fehlalarm', () => {
    // 2 % der Bildhöhe ist kein Passbild-Gesicht, sondern ein Muster.
    const kandidaten = [kandidat(90, [face(0.99, 10)]), kandidat(270, [])];

    expect(chooseUprightRotation(kandidaten)).toBeNull();
  });

  it('wertet das kleine Gesicht eines Kamerafotos (5 % der Bildhöhe) noch aus', () => {
    const klein = 0.05 * HOCHKANT.height;
    const kandidaten = [kandidat(0, [face(0.89, klein)]), kandidat(90, [face(0.78, klein)])];

    expect(chooseUprightRotation(kandidaten)).toBe(0);
  });

  it('nimmt je Kandidat den stärksten brauchbaren Treffer', () => {
    const kandidaten = [kandidat(90, [face(0.55), face(0.97)]), kandidat(270, [face(0.8)])];

    expect(chooseUprightRotation(kandidaten)).toBe(90);
  });

  it('ignoriert Gesichter ohne Punktwert', () => {
    const withoutValue: FaceBox = { left: 10, top: 10, width: 120, height: 160 };

    expect(chooseUprightRotation([kandidat(90, [withoutValue]), kandidat(270, [])])).toBeNull();
  });

  it('kommt mit unbrauchbaren Werten zurecht', () => {
    const broken: UprightCandidate[] = [
      { rotation: 90, image: { width: 0, height: 0 }, faces: [face(0.99)] },
      {
        rotation: 270,
        image: HOCHKANT,
        faces: [{ left: 0, top: 0, width: 10, height: Number.NaN, score: 0.99 }],
      },
    ];

    expect(chooseUprightRotation(broken)).toBeNull();
  });

  it('liefert ohne Kandidaten null', () => {
    expect(chooseUprightRotation([])).toBeNull();
  });
});
