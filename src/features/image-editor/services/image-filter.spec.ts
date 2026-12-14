import { describe, it, expect } from 'vitest';
import { calculateCanvasFilter } from './image-filter';
import { createPhotoEdit } from '@/shared/types/photo-edit.types';

/** Der Filterwert einer einzelnen Funktion, z. B. `brightness` -> `1.5`. */
function valueOf(filter: string, name: string): number {
  const treffer = new RegExp(`${name}\\(([^)]+)\\)`).exec(filter);
  return treffer === null ? Number.NaN : Number(treffer[1]);
}

describe('calculateCanvasFilter', () => {
  it('erzeugt bei Standardwerten keine Änderung', () => {
    expect(calculateCanvasFilter(createPhotoEdit())).toBe('none');
  });

  it('macht positive Helligkeit heller', () => {
    expect(valueOf(calculateCanvasFilter(createPhotoEdit({ brightness: 50 })), 'brightness')).toBeGreaterThan(
      1
    );
  });

  it('macht negative Helligkeit dunkler', () => {
    expect(valueOf(calculateCanvasFilter(createPhotoEdit({ brightness: -50 })), 'brightness')).toBeLessThan(
      1
    );
  });

  it('erhöht den Kontrast bei positivem Wert', () => {
    expect(valueOf(calculateCanvasFilter(createPhotoEdit({ contrast: 40 })), 'contrast')).toBeGreaterThan(1);
  });

  it('senkt den Kontrast bei negativem Wert', () => {
    expect(valueOf(calculateCanvasFilter(createPhotoEdit({ contrast: -40 })), 'contrast')).toBeLessThan(1);
  });

  it('erhöht die Sättigung bei positivem Wert', () => {
    expect(valueOf(calculateCanvasFilter(createPhotoEdit({ saturation: 60 })), 'saturate')).toBeGreaterThan(
      1
    );
  });

  it('senkt die Sättigung bei negativem Wert', () => {
    expect(valueOf(calculateCanvasFilter(createPhotoEdit({ saturation: -60 })), 'saturate')).toBeLessThan(1);
  });

  it('nimmt nur die tatsächlich veränderten Korrekturen auf', () => {
    const filter = calculateCanvasFilter(createPhotoEdit({ contrast: 20 }));

    expect(filter).toContain('contrast');
    expect(filter).not.toContain('brightness');
    expect(filter).not.toContain('saturate');
  });

  it('kombiniert mehrere Korrekturen', () => {
    const filter = calculateCanvasFilter(createPhotoEdit({ brightness: 10, contrast: 20, saturation: 30 }));

    expect(filter).toBe('brightness(1.1) contrast(1.2) saturate(1.3)');
  });

  it('begrenzt Werte oberhalb des zulässigen Bereichs', () => {
    expect(valueOf(calculateCanvasFilter(createPhotoEdit({ brightness: 5000 })), 'brightness')).toBe(2);
  });

  it('begrenzt Werte unterhalb des zulässigen Bereichs', () => {
    expect(valueOf(calculateCanvasFilter(createPhotoEdit({ brightness: -5000 })), 'brightness')).toBe(0);
  });

  it.each([[Number.NaN], [Number.POSITIVE_INFINITY], [Number.NEGATIVE_INFINITY]])(
    'behandelt %s wie „unverändert“',
    (value) => {
      expect(calculateCanvasFilter(createPhotoEdit({ brightness: value, contrast: value }))).toBe('none');
    }
  );

  it('enthält nie NaN oder Infinity', () => {
    const filter = calculateCanvasFilter(createPhotoEdit({ brightness: 33, contrast: -17, saturation: 7 }));

    expect(filter).not.toContain('NaN');
    expect(filter).not.toContain('Infinity');
  });

  it('nimmt die Farbtemperatur bewusst nicht auf (kein Filter dafür)', () => {
    expect(calculateCanvasFilter(createPhotoEdit({ temperature: -60 }))).toBe('none');
  });
});
