import { describe, it, expect } from 'vitest';
import { FaceTilingService } from './face-tiling.service';
import type { FaceBox } from '../types/auto-crop.types';

const service = new FaceTilingService();

describe('FaceTilingService.tilesFor', () => {
  it('legt quadratische Kacheln von einem Drittel der kurzen Seite mit halber Überlappung', () => {
    const tiles = service.tilesFor({ width: 4000, height: 3000 });

    expect(tiles.every((tile) => tile.width === 1000 && tile.height === 1000)).toBe(true);
    expect(new Set(tiles.map((tile) => tile.left))).toEqual(new Set([0, 500, 1000, 1500, 2000, 2500, 3000]));
    expect(new Set(tiles.map((tile) => tile.top))).toEqual(new Set([0, 500, 1000, 1500, 2000]));
    expect(tiles).toHaveLength(35);
  });

  it('schließt bündig mit dem Bildrand ab, wenn die Schrittweite nicht aufgeht', () => {
    const tiles = service.tilesFor({ width: 1100, height: 900 });

    expect(Math.max(...tiles.map((tile) => tile.left + tile.width))).toBe(1100);
    expect(Math.max(...tiles.map((tile) => tile.top + tile.height))).toBe(900);
    expect(tiles.every((tile) => tile.left >= 0 && tile.top >= 0)).toBe(true);
  });

  it('kachelt kleine Bilder nicht', () => {
    expect(service.tilesFor({ width: 200, height: 150 })).toEqual([]);
  });
});

describe('FaceTilingService.toImageSpace', () => {
  it('rechnet Box und Augen aus der verkleinerten Kachel ins Gesamtbild zurück', () => {
    const face: FaceBox = { left: 10, top: 20, width: 30, height: 40, eyesX: 25, eyesY: 35, score: 0.9 };

    const mapped = service.toImageSpace(face, { left: 1000, top: 500, width: 1000, height: 1000 }, 250);

    expect(mapped).toEqual({
      left: 1040,
      top: 580,
      width: 120,
      height: 160,
      eyesX: 1100,
      eyesY: 640,
      score: 0.9,
    });
  });
});

describe('FaceTilingService.merge', () => {
  it('fasst dasselbe Gesicht aus überlappenden Kacheln zusammen und behält den sichersten Treffer', () => {
    const faces: FaceBox[] = [
      { left: 100, top: 100, width: 100, height: 100, score: 0.6 },
      { left: 110, top: 105, width: 100, height: 100, score: 0.8 },
      { left: 900, top: 100, width: 100, height: 100, score: 0.7 },
    ];

    expect(service.merge(faces)).toEqual([
      { left: 110, top: 105, width: 100, height: 100, score: 0.8 },
      { left: 900, top: 100, width: 100, height: 100, score: 0.7 },
    ]);
  });
});
