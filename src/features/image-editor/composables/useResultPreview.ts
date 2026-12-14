import { shallowRef, type ShallowRef } from 'vue';
import type { ImageRenderService } from '../services/image-render.service';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';
import type { PreviewFeedback } from './usePreviewFeedback';

/** Kantenlänge der Ergebnis-Vorschau — groß genug zum Beurteilen, klein genug für jeden Reglerschritt. */
const PREVIEW_SIZE = 360;

/** Rückgabe von {@link useResultPreview}. */
export interface ResultPreview {
  /** Ergebnis-Vorschau als Canvas — bewusst kein Blob und kein JPEG. */
  readonly previewCanvas: ShallowRef<HTMLCanvasElement | null>;
  /**
   * Zeichnet die Ergebnis-Vorschau neu — synchron, klein und ohne Encoding,
   * damit jeder Reglerschritt sofort sichtbar wird.
   *
   * @param edit - aktuelle Bearbeitungsparameter
   */
  updatePreview(edit: PhotoEdit): void;
  /** Verwirft das Vorschau-Canvas. */
  release(): void;
}

/**
 * Die gerenderte Ergebnis-Vorschau des Editors.
 *
 * @param render - zentrale Render-Pipeline
 * @param feedback - geteilter Lade-/Fehlerzustand
 * @param bitmap - liefert das dekodierte Original
 */
export function useResultPreview(
  render: ImageRenderService,
  feedback: PreviewFeedback,
  bitmap: () => ImageBitmap | null
): ResultPreview {
  const previewCanvas = shallowRef<HTMLCanvasElement | null>(null);
  /** Wiederverwendetes Vorschau-Canvas — vermeidet einen DOM-Tausch je Bild. */
  let canvas: HTMLCanvasElement | null = null;

  return {
    previewCanvas,
    updatePreview(edit: PhotoEdit): void {
      const original = bitmap();
      if (original === null) {
        return;
      }
      try {
        canvas = render.renderToCanvas(original, edit, PREVIEW_SIZE, canvas ?? undefined);
        previewCanvas.value = canvas;
        feedback.error.value = null;
      } catch (cause: unknown) {
        feedback.report(cause, true, 'canvas');
      }
    },
    release(): void {
      canvas = null;
      previewCanvas.value = null;
    },
  };
}
