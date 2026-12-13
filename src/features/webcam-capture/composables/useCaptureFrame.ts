import { computed, type ComputedRef, type Ref } from 'vue';
import { CaptureFrameService } from '../services/capture-frame.service';
import type { CaptureFrame, DisplayLayout, Size } from '../types/webcam.types';
import { usePointerDrag } from './usePointerDrag';

/** Die vier Anfasser-Ecken zum Skalieren des Aufnahmerahmens. */
export type FrameCorner = 'nw' | 'ne' | 'sw' | 'se';

/** Rechteck in Anzeige-Pixeln (für die CSS-Positionierung des Rahmens). */
export interface DisplayRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Rückgabe von {@link useCaptureFrame}. */
export interface CaptureFrameHandles {
  /** Der Rahmen in Anzeige-Pixeln (Video -> Anzeige). */
  readonly displayRect: ComputedRef<DisplayRect>;
  /** Beginnt das Verschieben des Rahmens. */
  beginMove(event: PointerEvent): void;
  /** Beginnt das Skalieren an einer Ecke. */
  beginResize(corner: FrameCorner, event: PointerEvent): void;
}

/**
 * Macht den Aufnahmerahmen im Webcam-Overlay verschieb- und skalierbar.
 *
 * Der Rahmen wird in **Videokoordinaten** gehalten (die `capture()` benötigt);
 * dieses Composable rechnet Zeiger-Bewegungen (Anzeige-Pixel) über die
 * `object-fit: contain`-Abbildung des {@link CaptureFrameService} in Videopixel
 * um und begrenzt das Ergebnis auf die Videofläche. So bleibt das, was man
 * zieht, deckungsgleich mit dem, was aufgenommen wird.
 *
 * @param frame - aktueller Rahmen (Videokoordinaten)
 * @param video - native Videoauflösung
 * @param container - Größe der Anzeigefläche (Live-Container)
 * @param aspectRatio - Ziel-Seitenverhältnis Breite/Höhe
 * @param onChange - erhält den neuen, bereits begrenzten Rahmen
 * @param frames - Geometrie-Dienst (für Tests injizierbar)
 */
export function useCaptureFrame(
  frame: Ref<CaptureFrame>,
  video: Ref<Size>,
  container: Ref<Size>,
  aspectRatio: Ref<number>,
  onChange: (next: CaptureFrame) => void,
  frames: CaptureFrameService = new CaptureFrameService()
): CaptureFrameHandles {
  const layout = computed(() => frames.displayLayout(video.value, container.value));
  let startFrame: CaptureFrame = frame.value;

  const drag = usePointerDrag<'move' | FrameCorner>(
    (mode, displayDx, displayDy) => {
      // Anzeige-Delta -> Video-Delta (durch die Skalierung teilen).
      const scale = layout.value.scale || 1;
      const dx = displayDx / scale;
      const dy = displayDy / scale;
      const next =
        mode === 'move' ? translate(startFrame, dx, dy) : resize(startFrame, mode, dx, aspectRatio.value);
      // fitFrame erzwingt das Seitenverhältnis und begrenzt auf die Videofläche.
      onChange(frames.fitFrame(next, video.value, aspectRatio.value));
    },
    () => {
      startFrame = { ...frame.value };
    }
  );

  return {
    displayRect: computed(() => toDisplayRect(frame.value, layout.value)),
    beginMove: (event: PointerEvent): void => drag.begin('move', event),
    beginResize: (corner: FrameCorner, event: PointerEvent): void => drag.begin(corner, event),
  };
}

/** Rechnet den Rahmen von Video- in Anzeige-Pixel um. */
function toDisplayRect(frame: CaptureFrame, layout: DisplayLayout): DisplayRect {
  const { scale, offsetX, offsetY } = layout;
  return {
    left: offsetX + frame.x * scale,
    top: offsetY + frame.y * scale,
    width: frame.width * scale,
    height: frame.height * scale,
  };
}

/** Verschiebt den Rahmen (Größe bleibt). */
function translate(frame: CaptureFrame, dx: number, dy: number): CaptureFrame {
  return { ...frame, x: frame.x + dx, y: frame.y + dy };
}

/**
 * Skaliert den Rahmen an der gezogenen Ecke **unter Beibehaltung des
 * Seitenverhältnisses**: die Breite folgt der horizontalen Bewegung, die Höhe
 * wird daraus abgeleitet, und die gegenüberliegende Ecke bleibt der Ankerpunkt.
 * (Die endgültige Begrenzung/Rundung übernimmt `CaptureFrameService.fitFrame`.)
 */
function resize(frame: CaptureFrame, corner: FrameCorner, dx: number, aspectRatio: number): CaptureFrame {
  const east = corner.includes('e');
  const north = corner.includes('n');
  const width = east ? frame.width + dx : frame.width - dx;
  const height = width / aspectRatio;
  // Ankerpunkt = gegenüberliegende Ecke bleibt ortsfest.
  const right = frame.x + frame.width;
  const bottom = frame.y + frame.height;
  const x = east ? frame.x : right - width;
  const y = north ? bottom - height : frame.y;
  return { x, y, width, height };
}
