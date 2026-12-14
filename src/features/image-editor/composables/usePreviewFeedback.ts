import { ref, type Ref } from 'vue';
import { ImageError } from '@/shared/services/image-error.service';

/** Rückgabe von {@link usePreviewFeedback}. */
export interface PreviewFeedback {
  readonly isRendering: Ref<boolean>;
  readonly error: Ref<string | null>;
  /**
   * Meldet einen Fehler klassifiziert in der Konsole — und in `error` nur,
   * wenn der Lauf noch der aktuelle ist.
   *
   * @param cause - aufgetretener Fehler
   * @param current - `true`, wenn der Lauf nicht überholt wurde
   * @param fallback - Fehlerart, falls die Ursache keine `ImageError` ist
   */
  report(cause: unknown, current: boolean, fallback: 'decode' | 'encode' | 'canvas'): void;
}

/** Lade-/Fehlerzustand, den alle Bild-Ressourcen des Editors teilen. */
export function usePreviewFeedback(): PreviewFeedback {
  const isRendering = ref(false);
  const error = ref<string | null>(null);
  return {
    isRendering,
    error,
    report(cause, current, fallback): void {
      const failure = ImageError.from(cause, fallback);
      console.error('Die Editor-Vorschau konnte nicht erzeugt werden:', failure.cause ?? failure);
      if (current) {
        error.value = failure.message;
      }
    },
  };
}
