import { decodeImage } from '@/shared/utils/decode-image';
import type { PreviewFeedback } from './usePreviewFeedback';

/** Rückgabe von {@link useEditSource}. */
export interface EditSource {
  /** Das geladene Original oder `null`. */
  source(): Blob | null;
  /** Das einmal dekodierte Original oder `null`. */
  bitmap(): ImageBitmap | null;
  /**
   * Lädt ein Foto: dekodiert es genau einmal. Ein überholter Ladevorgang
   * schließt sein Bitmap gleich wieder.
   *
   * @param blob - Originalbild; es wird nie verändert
   */
  load(blob: Blob): Promise<void>;
  /** Gibt das Bitmap frei; ein laufender Ladevorgang gilt als überholt. */
  release(): void;
}

/**
 * Das Original im Editor — als Blob und als einmal dekodiertes
 * {@link ImageBitmap}, aus dem jeder Reglerschritt neu zeichnet.
 *
 * @param feedback - geteilter Lade-/Fehlerzustand
 */
export function useEditSource(feedback: PreviewFeedback): EditSource {
  let source: Blob | null = null;
  let bitmap: ImageBitmap | null = null;
  let loadRun = 0;

  return {
    source: () => source,
    bitmap: () => bitmap,
    async load(blob: Blob): Promise<void> {
      const run = ++loadRun;
      source = blob;
      feedback.isRendering.value = true;
      try {
        const decoded = await decodeImage(blob);
        if (run !== loadRun) {
          decoded.close();
          return;
        }
        bitmap = decoded;
      } catch (cause: unknown) {
        feedback.report(cause, run === loadRun, 'decode');
      } finally {
        if (run === loadRun) {
          feedback.isRendering.value = false;
        }
      }
    },
    release(): void {
      loadRun += 1;
      bitmap?.close();
      bitmap = null;
      source = null;
    },
  };
}
