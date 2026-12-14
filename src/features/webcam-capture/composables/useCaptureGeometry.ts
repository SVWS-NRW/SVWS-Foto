import { ref, type Ref } from 'vue';
import type { CaptureFrameService } from '../services/capture-frame.service';
import type { CaptureFrame, Rotation, Size } from '../types/webcam.types';

/** Standard-Seitenverhältnis Breite/Höhe: 3:4 (Passbild-Hochformat). */
const DEFAULT_ASPECT = 3 / 4;

/** Standard-Aufnahmerahmen im Seitenverhältnis 3:4 (Handbuch-Beispiel 240x320). */
const DEFAULT_FRAME: CaptureFrame = { x: 0, y: 0, width: 240, height: 320 };

/** Rückgabe von {@link useCaptureGeometry}. */
export interface CaptureGeometry {
  readonly frame: Ref<CaptureFrame>;
  readonly aspectRatio: Ref<number>;
  readonly videoSize: Ref<Size>;
  readonly rotation: Ref<Rotation>;
  /**
   * Übernimmt die native Videoauflösung (aus `loadedmetadata`) und legt einen
   * zentrierten Rahmen im aktuellen Seitenverhältnis an.
   */
  setVideoSize(size: Size): void;
  /**
   * Wechselt das Ziel-Seitenverhältnis (Breite/Höhe) und passt den Rahmen an:
   * bei bekannter Videogröße ein neuer zentrierter Rahmen, sonst der bisherige
   * Rahmen auf das Verhältnis getrimmt.
   */
  setAspectRatio(ratio: number): void;
  /** Dreht das kommende Standbild um 90 Grad im Uhrzeigersinn. */
  rotate(): void;
}

/**
 * Aufnahmerahmen, Seitenverhältnis, Videogröße und Drehung der Webcam-Aufnahme.
 *
 * @param frames - Rahmengeometrie
 */
export function useCaptureGeometry(frames: CaptureFrameService): CaptureGeometry {
  const frame = ref<CaptureFrame>({ ...DEFAULT_FRAME });
  const aspectRatio = ref<number>(DEFAULT_ASPECT);
  const videoSize = ref<Size>({ width: 0, height: 0 });
  const rotation = ref<Rotation>(0);

  return {
    frame,
    aspectRatio,
    videoSize,
    rotation,
    setVideoSize(size: Size): void {
      videoSize.value = size;
      frame.value = frames.centeredFrame(size, aspectRatio.value);
    },
    setAspectRatio(ratio: number): void {
      aspectRatio.value = ratio;
      frame.value =
        videoSize.value.width > 0
          ? frames.centeredFrame(videoSize.value, ratio)
          : frames.fitFrame(frame.value, videoSize.value, ratio);
    },
    rotate(): void {
      rotation.value = ((rotation.value + 90) % 360) as Rotation;
    },
  };
}
