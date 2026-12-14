/** Grobe Bilddrehung in 90-Grad-Schritten (im Uhrzeigersinn), passend zum Webcam-Modus. */
export type Rotation = 0 | 90 | 180 | 270;

/** Zuschnitt-Rechteck in Pixeln des (ggf. gedrehten) Quellbildes. */
export interface CropRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Pixelmaße eines Bildes. */
export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

/**
 * Wertebereich **aller** Bildkorrekturen (Helligkeit, Kontrast, Sättigung,
 * Farbtemperatur) — die einzige Stelle, an der er definiert wird.
 *
 * `0` bedeutet durchgehend **unverändert**, negative Werte wirken in die eine,
 * positive in die andere Richtung. Ein einheitlicher Bereich hält die
 * Regler-Semantik gleich und erspart jeder Komponente eigene Formeln.
 */
export const ADJUSTMENT_MIN = -100;
/** Siehe {@link ADJUSTMENT_MIN}. */
export const ADJUSTMENT_MAX = 100;

/**
 * Grenze der Feinrotation in Grad (±). Sie dient dem **Geraderücken** eines
 * leicht schiefen Fotos, nicht dem freien Drehen — dafür gibt es die groben
 * 90-Grad-Schritte in {@link Rotation}.
 */
export const FINE_ROTATION_LIMIT = 15;

/** Voreingestelltes Seitenverhältnis (Breite/Höhe) für Porträtaufnahmen. */
export const DEFAULT_ASPECT_RATIO = 3 / 4;

/**
 * Zuschnitt „ganzes Bild“. Die Maße sind bewusst unendlich: `clampCropRect`
 * liest nicht endliche Werte als „nicht gesetzt“ und zieht sie auf die
 * tatsächlichen Bildgrenzen. So lässt sich ein Ausschnitt beschreiben, bevor
 * die Bildmaße bekannt sind.
 */
export const WHOLE_IMAGE: CropRect = {
  left: 0,
  top: 0,
  width: Number.POSITIVE_INFINITY,
  height: Number.POSITIVE_INFINITY,
};

/** Alle Bildkorrekturen im Neutralzustand. */
export const NEUTRAL_ADJUSTMENTS = {
  fineRotation: 0,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
} as const;

/**
 * Nicht-destruktive Bearbeitung eines Fotos: **nur Parameter, kein verändertes
 * Bild**. Angewendet wird sie erst beim Rendern (Vorschau) bzw. beim Speichern.
 *
 * Reihenfolge der Anwendung (siehe `ImageRenderService`):
 * `Original → Drehung → Feinrotation → Zuschnitt → Farbkorrektur → Skalierung
 * → Weißabgleich → JPEG`.
 *
 * `crop` liegt im Pixelraum des **grob gedrehten** Bildes. Die Feinrotation
 * dreht den Bildinhalt *innerhalb* des Ausschnitts und lässt die
 * Zuschnitt-Geometrie damit unberührt; ebenso verändern die Farbkorrekturen
 * nie die Geometrie.
 */
export interface PhotoEdit {
  /** Grobe Drehung im Uhrzeigersinn. */
  readonly rotation: Rotation;
  /** Feinrotation in Grad (± {@link FINE_ROTATION_LIMIT}), 0 = gerade. */
  readonly fineRotation: number;
  /** Zuschnitt im Pixelraum des grob gedrehten Bildes. */
  readonly crop: CropRect;
  /** Gewähltes Seitenverhältnis-Preset (z. B. 3/4, 1) — zum Wieder-Öffnen. */
  readonly aspectRatio: number;
  /** Helligkeit: negativ = dunkler, 0 = unverändert, positiv = heller. */
  readonly brightness: number;
  /** Kontrast: negativ = flauer, 0 = unverändert, positiv = kräftiger. */
  readonly contrast: number;
  /** Sättigung: negativ = entsättigt, 0 = unverändert, positiv = gesättigt. */
  readonly saturation: number;
  /** Farbtemperatur: negativ = kühler (blauer), 0 = unverändert, positiv = wärmer. */
  readonly temperature: number;
}

/** Die rein farblichen/detailbezogenen Anteile einer {@link PhotoEdit}. */
export type PhotoAdjustments = Pick<PhotoEdit, 'brightness' | 'contrast' | 'saturation' | 'temperature'>;

/**
 * Baut eine {@link PhotoEdit} aus den Vorgaben — die einzige Stelle, an der
 * Standardwerte stehen. Ohne Angaben beschreibt das Ergebnis „ganzes Bild,
 * ungedreht, keine Korrekturen".
 *
 * @param overrides - abweichende Werte
 */
export function createPhotoEdit(overrides: Partial<PhotoEdit> = {}): PhotoEdit {
  return {
    rotation: 0,
    crop: WHOLE_IMAGE,
    aspectRatio: DEFAULT_ASPECT_RATIO,
    ...NEUTRAL_ADJUSTMENTS,
    ...overrides,
  };
}
