import { describe, it, expect } from 'vitest';
import { CaptureFrameService } from './capture-frame.service';

const service = new CaptureFrameService();

describe('CaptureFrameService.clampFrame', () => {
  const video = { width: 640, height: 480 };

  it('lässt einen passenden Rahmen unverändert', () => {
    expect(service.clampFrame({ x: 10, y: 20, width: 240, height: 320 }, video)).toEqual({
      x: 10,
      y: 20,
      width: 240,
      height: 320,
    });
  });

  it('zieht negative Koordinaten auf den Nullpunkt', () => {
    expect(service.clampFrame({ x: -50, y: -50, width: 100, height: 100 }, video)).toMatchObject({
      x: 0,
      y: 0,
    });
  });

  it('kürzt einen überstehenden Rahmen auf die Videofläche', () => {
    const frame = service.clampFrame({ x: 600, y: 400, width: 240, height: 320 }, video);

    expect(frame.x + frame.width).toBeLessThanOrEqual(video.width);
    expect(frame.y + frame.height).toBeLessThanOrEqual(video.height);
  });

  it('rundet Bruchteile von Pixeln', () => {
    expect(service.clampFrame({ x: 10.4, y: 20.6, width: 100.5, height: 100.4 }, video)).toEqual({
      x: 10,
      y: 21,
      width: 101,
      height: 100,
    });
  });

  it('liefert nie eine Breite oder Höhe von 0', () => {
    const frame = service.clampFrame({ x: 0, y: 0, width: 0, height: 0 }, video);

    expect(frame.width).toBeGreaterThan(0);
    expect(frame.height).toBeGreaterThan(0);
  });
});

describe('CaptureFrameService.displayLayout (object-fit: contain)', () => {
  it('zentriert mit Balken oben/unten, wenn der Container breiter ist', () => {
    // 640x480 in 800x480 => scale 1, seitlich je 80px Rand
    const layout = service.displayLayout({ width: 640, height: 480 }, { width: 800, height: 480 });
    expect(layout).toEqual({ scale: 1, offsetX: 80, offsetY: 0 });
  });

  it('skaliert herunter und rahmt oben/unten, wenn der Container flacher ist', () => {
    // 640x480 in 320x480 => scale 0.5, Video 320x240, oben/unten je 120px
    const layout = service.displayLayout({ width: 640, height: 480 }, { width: 320, height: 480 });
    expect(layout.scale).toBe(0.5);
    expect(layout.offsetX).toBe(0);
    expect(layout.offsetY).toBe(120);
  });

  it('fällt bei unbekannter Videogröße auf eine neutrale Abbildung zurück', () => {
    expect(service.displayLayout({ width: 0, height: 0 }, { width: 800, height: 480 })).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    });
  });
});

describe('CaptureFrameService.fitFrame (festes Seitenverhältnis)', () => {
  const video = { width: 640, height: 480 };

  it('leitet die Höhe aus der Breite und dem Verhältnis ab (3:4)', () => {
    const frame = service.fitFrame({ x: 0, y: 0, width: 240, height: 999 }, video, 3 / 4);
    expect(frame.width).toBe(240);
    expect(frame.height).toBe(320); // 240 / (3/4)
  });

  it('hält den Rahmen innerhalb der Videofläche (Verhältnis bleibt)', () => {
    const frame = service.fitFrame({ x: 600, y: 400, width: 240, height: 320 }, video, 3 / 4);
    expect(frame.x + frame.width).toBeLessThanOrEqual(video.width);
    expect(frame.y + frame.height).toBeLessThanOrEqual(video.height);
    expect(frame.width / frame.height).toBeCloseTo(3 / 4, 1);
  });

  it('verkleinert verhältnistreu, wenn die abgeleitete Höhe nicht passt', () => {
    // Breite 640 => Höhe 853 bei 3:4, passt nicht in 480 => auf Höhe 480 begrenzt
    const frame = service.fitFrame({ x: 0, y: 0, width: 640, height: 640 }, video, 3 / 4);
    expect(frame.height).toBeLessThanOrEqual(video.height);
    expect(frame.width / frame.height).toBeCloseTo(3 / 4, 1);
  });

  it('erzwingt eine Mindestgröße', () => {
    const frame = service.fitFrame({ x: 0, y: 0, width: 4, height: 4 }, video, 1, 32);
    expect(frame.width).toBe(32);
    expect(frame.height).toBe(32);
  });

  it('gibt den Rahmen unverändert (nur gerundet) zurück, solange die Videogröße unbekannt ist', () => {
    const frame = service.fitFrame({ x: 1.4, y: 2.6, width: 10, height: 10 }, { width: 0, height: 0 }, 3 / 4);
    expect(frame).toEqual({ x: 1, y: 3, width: 10, height: 10 });
  });
});

describe('CaptureFrameService.centeredFrame', () => {
  const video = { width: 640, height: 480 };

  it('zentriert den Rahmen im gewünschten Verhältnis', () => {
    const frame = service.centeredFrame(video, 1, 0.5); // Quadrat, halbe Bildkante
    expect(frame.width).toBe(frame.height);
    expect(frame.x + frame.width / 2).toBeCloseTo(video.width / 2, 0);
    expect(frame.y + frame.height / 2).toBeCloseTo(video.height / 2, 0);
  });
});
