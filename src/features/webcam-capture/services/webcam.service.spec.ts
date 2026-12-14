import { describe, it, expect, vi, afterEach } from 'vitest';
import { WebcamService } from './webcam.service';

const service = new WebcamService();

function mockMediaDevices(devices: Partial<MediaDeviceInfo>[], getUserMedia = vi.fn()): void {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { enumerateDevices: vi.fn().mockResolvedValue(devices), getUserMedia },
  });
}

afterEach(() => vi.restoreAllMocks());

describe('WebcamService.listDevices', () => {
  it('liefert nur Videogeräte', async () => {
    mockMediaDevices([
      { kind: 'videoinput', deviceId: 'cam1', label: 'Logitech' },
      { kind: 'audioinput', deviceId: 'mic1', label: 'Mikro' },
    ]);

    expect(await service.listDevices()).toEqual([{ deviceId: 'cam1', label: 'Logitech' }]);
  });

  it('vergibt einen Ersatznamen, solange der Browser kein Label preisgibt', async () => {
    mockMediaDevices([{ kind: 'videoinput', deviceId: 'cam1', label: '' }]);

    expect((await service.listDevices())[0]?.label).toBe('Kamera 1');
  });
});

describe('WebcamService.start', () => {
  it('fordert ohne Gerätewahl einen beliebigen Videostream an', async () => {
    const getUserMedia = vi.fn().mockResolvedValue('stream');
    mockMediaDevices([], getUserMedia);

    await service.start();

    expect(getUserMedia).toHaveBeenCalledWith({ video: {}, audio: false });
  });

  it('fordert die gewählte Kamera exakt an', async () => {
    const getUserMedia = vi.fn().mockResolvedValue('stream');
    mockMediaDevices([], getUserMedia);

    await service.start('cam1');

    expect(getUserMedia).toHaveBeenCalledWith({ video: { deviceId: { exact: 'cam1' } }, audio: false });
  });
});

describe('WebcamService.stop', () => {
  it('beendet alle Spuren des Streams', () => {
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }, { stop }] } as unknown as MediaStream;

    service.stop(stream);

    expect(stop).toHaveBeenCalledTimes(2);
  });

  it('verträgt einen fehlenden Stream', () => {
    expect(() => service.stop(null)).not.toThrow();
  });
});
