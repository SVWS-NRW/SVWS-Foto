import type { ImageSize, Rotation } from '@/shared/types/photo-edit.types';
import type { FaceBox } from '../types/auto-crop.types';

/**
 * Mindestgröße eines Gesichts, gemessen an der Bildhöhe. Kleinere Treffer sind
 * Muster in Kleidung oder Hintergrund, keine Gesichter. Selbst aufgenommene
 * Kamerafotos zeigen das Gesicht oft nur mit 5–8 % der Bildhöhe; die findet
 * die Kachelsuche der Erkennung, und sie sollen hier noch zählen.
 */
const MIN_FACE_SHARE = 0.04;

/**
 * Vorsprung, den der Sieger vor dem Zweitplatzierten haben muss.
 *
 * An 90 gemessenen Fällen (30 Fotos, beide Kipprichtungen, dazu Querformate mit
 * bereits aufrechtem Gesicht) lag der Vorsprung des richtigen Kandidaten bei
 * **mindestens 0,042**, im Mittel bei 0,137. Ein Schwellenwert darunter lässt
 * alle gemessenen Fälle durch und fängt trotzdem echte Patt-Situationen ab —
 * und bei Gleichstand wird lieber gar nicht gedreht.
 */
const MIN_SCORE_MARGIN = 0.03;

/** Ein Drehversuch samt der Gesichter, die darin gefunden wurden. */
export interface UprightCandidate {
  /** Drehung, mit der das Bild für diesen Versuch gedreht wurde (`0` = wie vorgefunden). */
  readonly rotation: Rotation;
  /** Maße des **gedrehten** Bildes, auf dem erkannt wurde. */
  readonly image: ImageSize;
  readonly faces: readonly FaceBox[];
}

/**
 * Entscheidet, welche Drehung ein quer liegendes Foto **richtig herum**
 * aufrichtet.
 *
 * ## Warum der Punktwert und nicht die Erkennung selbst
 * Die naheliegende Annahme — „ein gekipptes Gesicht wird nicht erkannt“ — ist
 * **falsch**. An 30 echten Passbildern gemessen (dasselbe Modell, dieselbe
 * Vorverarbeitung) findet BlazeFace das Gesicht in **jeder** Lage:
 *
 * | Lage des Gesichts | Erkennung | Punktwert |
 * |---|---|---|
 * | aufrecht | immer | **0,95–0,98** |
 * | quer (90° gekippt) | immer | 0,77–0,89 |
 * | kopfüber (180° daneben) | immer | 0,53–0,74 |
 *
 * Auch die Gesichtsgröße taugt nicht: Sie ist in beiden Drehungen praktisch
 * gleich (0,28 vs. 0,31 der Bildhöhe) — eine Entscheidung danach ist ein
 * Münzwurf und lag in der Messung bei 4 von 12 Fotos daneben. Der **Punktwert**
 * trennt dagegen sauber, und zwar in allen 90 gemessenen Fällen.
 *
 * ## Warum die Drehung 0 mitspielt
 * Ein Querformat muss nicht falsch gehalten worden sein — es kann schlicht ein
 * breiter Ausschnitt mit aufrecht stehender Person sein. Dann ist **nicht
 * drehen** die richtige Antwort, und sie gewinnt hier von selbst, weil das
 * aufrechte Gesicht den höchsten Punktwert liefert.
 *
 * @param candidates - die geprüften Drehungen mit ihrem Erkennungsergebnis
 * @returns die aufrichtende Drehung (`0` = so lassen) oder `null`, wenn keine
 *          Richtung deutlich genug gewinnt — dann wird ebenfalls nicht gedreht
 */
export function chooseUprightRotation(candidates: readonly UprightCandidate[]): Rotation | null {
  const bewertet = candidates
    .map((candidate) => ({ rotation: candidate.rotation, score: bestScore(candidate) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const sieger = bewertet[0];
  if (sieger === undefined) {
    return null;
  }
  const zweiter = bewertet[1]?.score ?? 0;
  return sieger.score - zweiter >= MIN_SCORE_MARGIN ? sieger.rotation : null;
}

/** Bester Punktwert unter den ausreichend großen Gesichtern (0 = keines brauchbar). */
function bestScore(candidate: UprightCandidate): number {
  const mindestens = MIN_FACE_SHARE * candidate.image.height;
  if (!Number.isFinite(mindestens) || mindestens <= 0) {
    return 0;
  }
  let bester = 0;
  for (const face of candidate.faces) {
    const score = face.score ?? 0;
    if (
      Number.isFinite(face.height) &&
      face.height >= mindestens &&
      Number.isFinite(score) &&
      score > bester
    ) {
      bester = score;
    }
  }
  return bester;
}
