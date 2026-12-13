/**
 * Rahmen-Stil des Auto-Zuschnitts. Bestimmt, wie eng das Gesicht im Ausschnitt
 * sitzt (Füllgrad und Kopf-Luft).
 *
 * - `passport`: gefüllt wie ein Ausweisfoto (Kopf mittig, wenig Rand).
 * - `portrait`: mehr Rand um den Kopf, lockerere Wirkung.
 */
export type FramingStyle = 'passport' | 'portrait';

/**
 * Erkanntes Gesicht in Pixeln des zur Erkennung übergebenen Bildes.
 *
 * Optional die Augenlinie (`eyesX`/`eyesY`) — falls das Modell Landmarks liefert,
 * wird sie für eine natürlichere vertikale Zentrierung genutzt.
 */
export interface FaceBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** Horizontale Augenmitte in Pixeln, falls erkannt. */
  readonly eyesX?: number;
  /** Vertikale Augenlinie in Pixeln, falls erkannt. */
  readonly eyesY?: number;
  /**
   * Sicherheit des Modells (0..1), falls mitgeliefert.
   *
   * Für den Zuschnitt belanglos — er nimmt ohnehin das größte Gesicht. Wichtig
   * ist der Wert für die **Ausrichtung**: Er ist das einzige Merkmal, das
   * verlässlich zwischen einem aufrechten und einem gekippten Gesicht
   * unterscheidet (siehe `upright-rotation.ts`).
   */
  readonly score?: number;
}

/**
 * Ergebnis eines Auto-Zuschnitt-Laufs.
 *
 * - `cropped`: ein Gesicht wurde erkannt, `value` enthält das Ergebnis.
 * - `noFace`: kein Gesicht gefunden — ein gültiges Ergebnis, **kein** Fehler.
 * - `superseded`: der Lauf wurde von einem neueren überholt; sein Ergebnis darf
 *   den aktuellen Editor-/Kachelzustand nicht mehr verändern.
 *
 * Technische Fehler werden nicht hier abgebildet, sondern als `ImageError`
 * geworfen.
 */
export type AutoCropOutcome<T> =
  | { readonly status: 'cropped'; readonly value: T }
  | { readonly status: 'noFace' }
  | { readonly status: 'superseded' };
