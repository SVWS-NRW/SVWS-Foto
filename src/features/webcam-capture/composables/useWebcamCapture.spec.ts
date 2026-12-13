import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { effectScope } from 'vue';
import { useWebcamCapture } from './useWebcamCapture';
import { useStudentListStore } from '@/stores/student-list.store';
import type { WebcamService } from '../services/webcam.service';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';

function start(patchFoto = vi.fn().mockResolvedValue(undefined)): {
  capture: ReturnType<typeof useWebcamCapture>;
  webcam: WebcamService;
  stop: () => void;
} {
  const webcam = {
    start: vi.fn().mockResolvedValue('stream'),
    stop: vi.fn(),
    listDevices: vi.fn().mockResolvedValue([{ deviceId: 'cam1', label: 'Kamera 1' }]),
    capture: vi.fn().mockReturnValue('QUJD'),
  } as unknown as WebcamService;
  const api = { patchFoto } as unknown as PersonFotoApi;
  const scope = effectScope();
  const capture = scope.run(() => useWebcamCapture(webcam, api)) as ReturnType<typeof useWebcamCapture>;
  return { capture, webcam, stop: () => scope.stop() };
}

const video = {} as HTMLVideoElement;

describe('useWebcamCapture', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('startet die Kamera, merkt das Gerät und gibt sie beim Verlassen frei', async () => {
    const { capture, webcam, stop } = start();

    await capture.start('cam1');

    expect(capture.stream.value).toBe('stream');
    expect(capture.activeDeviceId.value).toBe('cam1');
    expect(capture.devices.value).toHaveLength(1);
    stop();
    expect(webcam.stop).toHaveBeenLastCalledWith('stream');
  });

  it('meldet einen verweigerten Kamerazugriff', async () => {
    const { capture, webcam } = start();
    vi.mocked(webcam.start).mockRejectedValue(new Error('NotAllowedError'));

    await capture.start();

    expect(capture.errorMessage.value).not.toBeNull();
  });

  it('dreht in 90-Grad-Schritten und zentriert den Rahmen zur Videogröße', () => {
    const { capture } = start();

    capture.rotate();
    capture.rotate();
    capture.rotate();
    capture.rotate();
    capture.rotate();
    capture.setVideoSize({ width: 640, height: 480 });

    expect(capture.rotation.value).toBe(90);
    expect(capture.frame.value.height).toBeLessThanOrEqual(480);
    expect(capture.frame.value.width / capture.frame.value.height).toBeCloseTo(3 / 4, 1);
  });

  it('nimmt mit Rahmen und Drehung auf und speichert genau diesen Schüler', async () => {
    const patchFoto = vi.fn().mockResolvedValue(undefined);
    const { capture, webcam } = start(patchFoto);
    const store = useStudentListStore();
    capture.rotate();

    capture.capture(video);
    const gespeichert = await capture.saveTo(7);

    expect(webcam.capture).toHaveBeenCalledWith(video, capture.frame.value, 90);
    expect(patchFoto).toHaveBeenCalledWith({ id: 7, foto: 'QUJD' });
    expect(gespeichert).toBe(true);
    expect(store.personIdsWithPhoto).toContain(7);
    expect(capture.capturedPreview.value).toBeNull();
  });

  it('speichert ohne Aufnahme nichts', async () => {
    const patchFoto = vi.fn();
    const { capture } = start(patchFoto);

    expect(await capture.saveTo(7)).toBe(false);
    expect(patchFoto).not.toHaveBeenCalled();
    expect(capture.errorMessage.value).toContain('noch kein Foto');
  });

  it('behält das Standbild, wenn der Server ablehnt', async () => {
    const { capture } = start(vi.fn().mockRejectedValue(new Error('500')));
    capture.capture(video);

    expect(await capture.saveTo(7)).toBe(false);
    expect(capture.capturedPreview.value).toBe('data:image/jpeg;base64,QUJD');
    expect(capture.isSaving.value).toBe(false);
  });
});
