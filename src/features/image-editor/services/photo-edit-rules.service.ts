import {
  isValidAspectRatio,
  normalizeAdjustment,
  normalizeFineRotation,
  normalizeRotation,
  sameCropRect,
} from '@/shared/utils/crop-invariants';
import { DEFAULT_ASPECT_RATIO, type PhotoEdit } from '@/shared/types/photo-edit.types';

/**
 * Wertebereiche und Gleichheit einer {@link PhotoEdit} — die Regeln, an denen
 * jede Änderung im Editor vorbeigeht.
 */
export class PhotoEditRulesService {
  /** Verengt alle Felder auf ihre zulässigen Bereiche (Invarianten). */
  sanitize(edit: PhotoEdit): PhotoEdit {
    return {
      rotation: normalizeRotation(edit.rotation),
      fineRotation: normalizeFineRotation(edit.fineRotation),
      crop: edit.crop,
      aspectRatio: isValidAspectRatio(edit.aspectRatio) ? edit.aspectRatio : DEFAULT_ASPECT_RATIO,
      brightness: normalizeAdjustment(edit.brightness),
      contrast: normalizeAdjustment(edit.contrast),
      saturation: normalizeAdjustment(edit.saturation),
      temperature: normalizeAdjustment(edit.temperature),
    };
  }

  /** Feldweiser Vergleich zweier Bearbeitungen. */
  sameEdit(a: PhotoEdit, b: PhotoEdit): boolean {
    return (
      a.rotation === b.rotation &&
      a.fineRotation === b.fineRotation &&
      a.aspectRatio === b.aspectRatio &&
      a.brightness === b.brightness &&
      a.contrast === b.contrast &&
      a.saturation === b.saturation &&
      a.temperature === b.temperature &&
      sameCropRect(a.crop, b.crop)
    );
  }
}
