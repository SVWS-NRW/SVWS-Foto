import { ImageError } from '@/shared/services/image-error.service';
import { clampCropRect, isRenderableSize, isValidAspectRatio } from '@/shared/utils/crop-invariants';
import type { CropRect, ImageSize } from '@/shared/types/photo-edit.types';
import type { FaceBox, FramingStyle } from '../types/auto-crop.types';

/** Rahmen-Parameter je Stil. */
interface StyleParams {
  /** Anteil, den die Gesichtshöhe an der Ausschnitthöhe einnimmt (kleiner = mehr Rand). */
  readonly faceHeightFraction: number;
  /** Vertikale Lage der Augenlinie im Ausschnitt (0 = oben, 1 = unten). */
  readonly eyesFromTop: number;
  /**
   * Mindestluft über der erkannten Gesichtsbox, als Vielfaches der Gesichtshöhe
   * — die Untergrenze, wenn sich der Scheitel nicht schätzen lässt.
   *
   * BlazeFace liefert die Box je nach Aufnahme mal ab der Stirn, mal ab den
   * Brauen; **die Haare gehören nie dazu**. Ohne diese Zugabe schneidet gerade
   * der enge Ausschnitt den Haaransatz ab.
   */
  readonly hairHeadroom: number;
  /**
   * Zusätzliche Luft über dem geschätzten Scheitel, als Vielfaches der
   * geschätzten Kopfhöhe. Damit landet der Kopf nicht bündig an der Oberkante.
   */
  readonly crownMargin: number;
}

const STYLE_PARAMS: Readonly<Record<FramingStyle, StyleParams>> = {
  // „Eng“ (passport) füllt das Bild stärker mit dem Gesicht, „Locker“ (portrait) lässt
  // mehr Rand um den Kopf: Ein kleinerer Anteil der Gesichtshöhe ergibt einen größeren Ausschnitt.
  passport: { faceHeightFraction: 0.4, eyesFromTop: 0.42, hairHeadroom: 0.9, crownMargin: 0.12 },
  portrait: { faceHeightFraction: 0.32, eyesFromTop: 0.4, hairHeadroom: 1.15, crownMargin: 0.2 },
};

/**
 * Wo die Augen innerhalb der Gesichtsbox liegen, wenn keine Landmarks vorhanden
 * sind: **fachliche Heuristik**, kein gemessener Wert. Bei einer typischen
 * BlazeFace-Box liegt die Augenlinie etwas oberhalb der Boxmitte; 0,45 hat sich
 * dafür bewährt. Der Wert täuscht keine Genauigkeit vor — er ist nur besser als
 * die Boxmitte.
 */
const EYES_WITHIN_FACE = 0.45;

/**
 * Berechnet aus einem erkannten Gesicht einen Zuschnitt-Rahmen — reine,
 * testbare Geometrie ohne Vue, Canvas oder Modell.
 *
 * Der Rahmen wird an der Augenlinie (ersatzweise am Gesicht) ausgerichtet, auf
 * das gewünschte Seitenverhältnis gebracht und seitenverhältnis-treu in die
 * Bildgrenzen eingepasst. So lässt sich der Auto-Zuschnitt in die bestehende,
 * nicht-destruktive {@link CropService}-Pipeline einspeisen, ohne den Editor
 * umzubauen.
 *
 * Alle Koordinaten liegen im Pixelraum **desselben** Bildes, auf dem die
 * Erkennung lief (im Editor das bereits gedrehte Anzeigebild, im Stapellauf das
 * Original).
 */
export class FaceCropService {
  /**
   * Wählt das für den Zuschnitt maßgebliche Gesicht: das **flächengrößte**.
   *
   * Bewusst beibehaltene Heuristik. Für Passbild- und Klassenfoto-Aufnahmen —
   * den Regelfall dieses Moduls — ist die abgebildete Person die dem Objektiv
   * nächste und damit größte; ein Gesicht im Hintergrund gewinnt nur, wenn es
   * tatsächlich mehr Fläche belegt. Eine bessere Auswahl (Bildmitte, Schärfe,
   * Konfidenz) wäre ein eigenes Thema und wird hier nicht vorweggenommen.
   *
   * Boxen ohne brauchbare Fläche (nicht endlich, 0 oder negativ) werden
   * übergangen, damit sie nie in die Geometrie gelangen.
   *
   * @param faces - alle erkannten Gesichter
   * @returns das größte brauchbare Gesicht oder `null`
   */
  selectPrimaryFace(faces: readonly FaceBox[]): FaceBox | null {
    let best: FaceBox | null = null;
    let bestArea = 0;
    for (const face of faces) {
      if (!this.isUsableFace(face)) {
        continue;
      }
      const area = face.width * face.height;
      if (best === null || area > bestArea) {
        best = face;
        bestArea = area;
      }
    }
    return best;
  }

  /**
   * Berechnet den Zuschnitt für ein Gesicht.
   *
   * @param face - erkanntes Gesicht (in Pixeln des Bildes); darf über den Rand hinausragen
   * @param image - Maße des Bildes, in dem der Ausschnitt liegt
   * @param aspectRatio - Zielverhältnis Breite/Höhe (z. B. 3/4)
   * @param style - Rahmen-Stil (eng/locker)
   * @returns ein gültiger, ganzzahliger {@link CropRect} innerhalb des Bildes
   * @throws {ImageError} `parameter` bei unbrauchbaren Bildmaßen, Seitenverhältnissen oder Gesichtern
   */
  computeCrop(face: FaceBox, image: ImageSize, aspectRatio: number, style: FramingStyle): CropRect {
    if (!isRenderableSize(image)) {
      throw new ImageError('parameter', { detail: 'Das Bild hat keine renderbare Fläche.' });
    }
    if (!isValidAspectRatio(aspectRatio)) {
      throw new ImageError('parameter', { detail: 'Das Seitenverhältnis muss endlich und größer 0 sein.' });
    }
    if (!this.isUsableFace(face)) {
      throw new ImageError('parameter', { detail: 'Die Gesichtsbox hat keine brauchbare Fläche.' });
    }

    const params = STYLE_PARAMS[style];

    // Erst die Größe seitenverhältnis-treu ins Bild einpassen, dann erst
    // positionieren. Andersherum ginge die Ausrichtung an der Augenlinie beim
    // Verkleinern verloren — der Ausschnitt landete mittig auf dem Gesicht und
    // schnitt oben die Haare ab.
    const wunschHeight = face.height / params.faceHeightFraction;
    const wunschWidth = wunschHeight * aspectRatio;
    const scale = Math.min(1, image.width / wunschWidth, image.height / wunschHeight);
    const width = wunschWidth * scale;
    const height = wunschHeight * scale;

    const anchorX = this.eyeAnchor(face.eyesX, image.width) ?? face.left + face.width / 2;
    const anchorY = this.eyeAnchor(face.eyesY, image.height) ?? face.top + face.height * EYES_WITHIN_FACE;

    return clampCropRect(
      {
        left: this.clampStart(anchorX - width / 2, width, image.width),
        top: this.clampStart(this.topEdge(anchorY, height, face, params), height, image.height),
        width,
        height,
      },
      image
    );
  }

  /**
   * Obere Kante des Ausschnitts — die höchste (kleinste) der drei Vorgaben:
   *
   * 1. Ausrichtung an der Augenlinie (`eyesFromTop`),
   * 2. Luft über dem **geschätzten Scheitel** (siehe {@link crownOf}),
   * 3. Mindestluft über der Gesichtsbox als Untergrenze.
   *
   * Die drei sichern sich gegenseitig ab: Die Scheitelschätzung passt sich der
   * einzelnen Aufnahme an, greift aber nur mit erkannter Augenlinie; die feste
   * Zugabe trägt, wenn nur die Box bekannt ist. Ist das Foto nach oben zu Ende,
   * begrenzt anschließend {@link clampStart} — mehr als vorhanden ist, lässt
   * sich nicht zeigen.
   */
  private topEdge(anchorY: number, height: number, face: FaceBox, params: StyleParams): number {
    const nachAugenlinie = anchorY - height * params.eyesFromTop;
    const kopfhoehe = 2 * (face.top + face.height - anchorY);
    const aboveCrown =
      kopfhoehe > 0
        ? this.crownOf(anchorY, kopfhoehe) - params.crownMargin * kopfhoehe
        : Number.POSITIVE_INFINITY;
    const aboveBox = face.top - params.hairHeadroom * face.height;
    return Math.min(nachAugenlinie, aboveCrown, aboveBox);
  }

  /**
   * Geschätzter Scheitel (Kopfoberkante **mit** Haaren): Die Augenlinie liegt
   * etwa auf halber Kopfhöhe, das Kinn am unteren Rand der Gesichtsbox. Aus dem
   * Abstand Augen–Kinn folgt damit der Abstand Augen–Scheitel.
   *
   * Das ist belastbarer als ein fester Zuschlag auf die Boxoberkante, denn wo
   * die Box oben endet, schwankt je nach Aufnahme und Kopfhaltung.
   */
  private crownOf(anchorY: number, kopfhoehe: number): number {
    return anchorY - kopfhoehe / 2;
  }

  /**
   * Nimmt eine Augen-Koordinate nur an, wenn sie endlich ist und im Bild liegt.
   *
   * Fehlt sie oder liegt sie daneben (halb verdecktes Gesicht, Ausreißer des
   * Modells), greift die Ersatzrechnung aus der Gesichtsbox — nur eine der
   * beiden Achsen kann betroffen sein, sie werden getrennt geprüft.
   */
  private eyeAnchor(value: number | undefined, bound: number): number | null {
    if (value === undefined || !Number.isFinite(value) || value < 0 || value > bound) {
      return null;
    }
    return value;
  }

  /** Endliche Box mit echter Fläche — alles andere ist für die Geometrie unbrauchbar. */
  private isUsableFace(face: FaceBox): boolean {
    const values = [face.left, face.top, face.width, face.height];
    return values.every((value) => Number.isFinite(value)) && face.width > 0 && face.height > 0;
  }

  /** Hält einen Achsen-Startwert so, dass `[start, start+length]` im Bild bleibt. */
  private clampStart(start: number, length: number, bound: number): number {
    return Math.min(Math.max(0, start), Math.max(0, bound - length));
  }
}
