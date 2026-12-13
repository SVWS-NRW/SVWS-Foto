import type { CaptureFrame, DisplayLayout, Size } from '../types/webcam.types';

/**
 * Geometrie des Aufnahmerahmens: Abbildung zwischen Video- und
 * Anzeigekoordinaten sowie Einpassen, Zentrieren und Beschneiden des Rahmens.
 * Reine Rechnung ohne DOM.
 */
export class CaptureFrameService {
  /**
   * Berechnet Skalierung und Versatz des Live-Videos im Container
   * (`object-fit: contain`) — Grundlage, um den Aufnahmerahmen zwischen Video-
   * und Anzeigekoordinaten umzurechnen.
   *
   * @param video - native Videoauflösung
   * @param container - Größe der Anzeigefläche
   */
  displayLayout(video: Size, container: Size): DisplayLayout {
    if (video.width <= 0 || video.height <= 0) {
      return { scale: 1, offsetX: 0, offsetY: 0 };
    }
    const scale = Math.min(container.width / video.width, container.height / video.height);
    return {
      scale,
      offsetX: (container.width - video.width * scale) / 2,
      offsetY: (container.height - video.height * scale) / 2,
    };
  }

  /**
   * Passt einen (verschobenen/skalierten) Rahmen an ein festes
   * Seitenverhältnis an und begrenzt ihn auf Videofläche + Mindestgröße.
   *
   * Das Seitenverhältnis hat Vorrang: die Höhe wird stets aus der Breite
   * abgeleitet (`aspectRatio = Breite/Höhe`). Passt der Rahmen nicht mehr ins
   * Bild, wird er unter Beibehaltung des Verhältnisses verkleinert.
   *
   * @param frame - gewünschter Rahmen in Videokoordinaten
   * @param video - native Videoauflösung
   * @param aspectRatio - Ziel-Seitenverhältnis Breite/Höhe (z. B. 0.75 = 3:4)
   * @param minSize - kleinste zulässige Kantenlänge in Videopixeln
   */
  fitFrame(frame: CaptureFrame, video: Size, aspectRatio: number, minSize = 32): CaptureFrame {
    if (video.width <= 0 || video.height <= 0) {
      return this.round(frame);
    }
    let width = frame.width;
    let height = width / aspectRatio;
    // In die Videofläche einpassen (Verhältnis beibehalten).
    if (width > video.width) {
      width = video.width;
      height = width / aspectRatio;
    }
    if (height > video.height) {
      height = video.height;
      width = height * aspectRatio;
    }
    // Mindestgröße erzwingen (Verhältnis beibehalten).
    if (width < minSize) {
      width = minSize;
      height = width / aspectRatio;
    }
    if (height < minSize) {
      height = minSize;
      width = height * aspectRatio;
    }
    const x = Math.min(Math.max(0, frame.x), video.width - width);
    const y = Math.min(Math.max(0, frame.y), video.height - height);
    return this.round({ x, y, width, height });
  }

  /**
   * Erzeugt einen zentrierten Rahmen im gewünschten Seitenverhältnis, der
   * einen Großteil des Bildes einnimmt (Startgröße beim Umschalten).
   *
   * @param video - native Videoauflösung
   * @param aspectRatio - Ziel-Seitenverhältnis Breite/Höhe
   * @param coverage - Anteil der Bildkante, den der Rahmen belegen soll (0..1)
   */
  centeredFrame(video: Size, aspectRatio: number, coverage = 0.85): CaptureFrame {
    if (video.width <= 0 || video.height <= 0) {
      return { x: 0, y: 0, width: 1, height: 1 };
    }
    let width = video.width * coverage;
    let height = width / aspectRatio;
    if (height > video.height * coverage) {
      height = video.height * coverage;
      width = height * aspectRatio;
    }
    return this.fitFrame(
      { x: (video.width - width) / 2, y: (video.height - height) / 2, width, height },
      video,
      aspectRatio
    );
  }

  /** Rundet alle Rahmenwerte auf ganze Pixel. */
  private round(frame: CaptureFrame): CaptureFrame {
    return {
      x: Math.round(frame.x),
      y: Math.round(frame.y),
      width: Math.round(frame.width),
      height: Math.round(frame.height),
    };
  }

  /**
   * Beschneidet den Aufnahmerahmen auf die Videofläche, damit `drawImage` nie
   * außerhalb des Bildes liest.
   *
   * @param frame - vom Anwender verschobener/skalierter Rahmen
   * @param video - Maße des Live-Bildes
   */
  clampFrame(frame: CaptureFrame, video: { width: number; height: number }): CaptureFrame {
    const x = Math.min(Math.max(0, Math.round(frame.x)), Math.max(0, video.width - 1));
    const y = Math.min(Math.max(0, Math.round(frame.y)), Math.max(0, video.height - 1));
    return {
      x,
      y,
      width: Math.max(1, Math.min(Math.round(frame.width), video.width - x)),
      height: Math.max(1, Math.min(Math.round(frame.height), video.height - y)),
    };
  }
}
