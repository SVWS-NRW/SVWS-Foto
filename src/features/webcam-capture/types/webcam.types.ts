/** Der verschiebbare, skalierbare Aufnahmerahmen über dem Live-Bild. */
export interface CaptureFrame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Abmessungen (Breite/Höhe) einer Fläche in Pixeln. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * Abbildung Video- <-> Anzeigekoordinaten bei `object-fit: contain`: das Video
 * wird zentriert in den Container skaliert, ringsum bleibt ein Rand (Letterbox).
 */
export interface DisplayLayout {
  /** Faktor Video-Pixel -> Anzeige-Pixel. */
  readonly scale: number;
  /** Linker Rand des dargestellten Videos im Container (Anzeige-Pixel). */
  readonly offsetX: number;
  /** Oberer Rand des dargestellten Videos im Container (Anzeige-Pixel). */
  readonly offsetY: number;
}

/** Erlaubte Drehungen des Standbildes (Handbuch 2.3: 90-Grad-Schritte). */
export type Rotation = 0 | 90 | 180 | 270;

/** Eine auswählbare Kamera. */
export interface VideoDevice {
  readonly deviceId: string;
  readonly label: string;
}
