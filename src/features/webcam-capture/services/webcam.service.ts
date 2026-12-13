import { ImageScalingService } from '@/shared/services/image-scaling.service';
import { CaptureFrameService } from './capture-frame.service';
import type { CaptureFrame, Rotation, VideoDevice } from '../types/webcam.types';

/**
 * Kapselt den Webcam-Zugriff (`getUserMedia`) sowie das Freistellen und Drehen
 * des Standbildes.
 */
export class WebcamService {
  /**
   * @param scaling - Base64-Umwandlung
   * @param frames - Rahmengeometrie (Beschneiden auf die Videofläche)
   */
  constructor(
    private readonly scaling: ImageScalingService = new ImageScalingService(),
    private readonly frames: CaptureFrameService = new CaptureFrameService()
  ) {}

  /**
   * Listet die verfügbaren Kameras.
   *
   * @remarks Aussagekräftige `label`-Werte liefert der Browser erst, nachdem
   *          der Anwender den Kamerazugriff einmal erlaubt hat.
   */
  async listDevices(): Promise<VideoDevice[]> {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((device) => device.kind === 'videoinput')
      .map((device, index) => ({
        deviceId: device.deviceId,
        label: device.label === '' ? `Kamera ${index + 1}` : device.label,
      }));
  }

  /**
   * Startet den Kamerastream.
   *
   * @param deviceId - gewünschte Kamera; ohne Angabe wählt der Browser
   * @throws {Error} wenn der Anwender den Zugriff verweigert
   */
  async start(deviceId?: string): Promise<MediaStream> {
    const video: MediaTrackConstraints = deviceId === undefined ? {} : { deviceId: { exact: deviceId } };
    return navigator.mediaDevices.getUserMedia({ video, audio: false });
  }

  /** Beendet alle Spuren eines Streams und gibt die Kamera frei. */
  stop(stream: MediaStream | null): void {
    stream?.getTracks().forEach((track) => track.stop());
  }

  /**
   * Hält den Ausschnitt des Live-Bildes als Base64-JPG fest.
   *
   * @param video - das Element, das den Stream anzeigt
   * @param frame - Aufnahmerahmen in Videokoordinaten
   * @param rotation - Drehung im Uhrzeigersinn
   * @returns Base64-Nutzdaten ohne `data:`-Präfix
   * @throws {Error} wenn kein 2D-Kontext verfügbar ist
   */
  capture(video: HTMLVideoElement, frame: CaptureFrame, rotation: Rotation = 0): string {
    const safe = this.frames.clampFrame(frame, { width: video.videoWidth, height: video.videoHeight });
    const rotated = rotation === 90 || rotation === 270;

    const canvas = document.createElement('canvas');
    canvas.width = rotated ? safe.height : safe.width;
    canvas.height = rotated ? safe.width : safe.height;

    const context = canvas.getContext('2d');
    if (context === null) {
      throw new Error('Der Browser stellt keinen 2D-Canvas-Kontext bereit.');
    }
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((rotation * Math.PI) / 180);
    context.drawImage(
      video,
      safe.x,
      safe.y,
      safe.width,
      safe.height,
      -safe.width / 2,
      -safe.height / 2,
      safe.width,
      safe.height
    );
    return this.scaling.toBase64Payload(canvas.toDataURL('image/jpeg', 0.92));
  }
}
