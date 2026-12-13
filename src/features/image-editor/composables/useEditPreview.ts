import { onScopeDispose } from 'vue';
import { ImageRenderService } from '../services/image-render.service';
import { useEditDisplay, type EditDisplay } from './useEditDisplay';
import { useEditSource } from './useEditSource';
import { usePreviewFeedback, type PreviewFeedback } from './usePreviewFeedback';
import { useResultPreview, type ResultPreview } from './useResultPreview';

/** Rückgabe von {@link useEditPreview}. */
export interface EditPreview
  extends
    Pick<PreviewFeedback, 'isRendering' | 'error'>,
    Omit<EditDisplay, 'release'>,
    Omit<ResultPreview, 'release'> {
  /**
   * Lädt ein Foto in den Editor: dekodiert es genau einmal.
   *
   * @param blob - Originalbild; es wird nie verändert
   */
  load(blob: Blob): Promise<void>;
  /** Gibt Bitmap und Objekt-URL frei; danach ist kein Bild mehr geladen. */
  release(): void;
}

/**
 * Die **Bild-Ressourcen** des Editors: das einmal dekodierte Original, die
 * gedrehte Quelle des Zuschnitt-Rahmens und die gerenderte Ergebnis-Vorschau.
 *
 * ## Warum das getrennt vom Bearbeitungszustand liegt
 * Der Zustand ist die `PhotoEdit`; alles hier ist deren *Ergebnis*. Das
 * Original wird **einmal** je geöffnetem Foto dekodiert und als
 * {@link ImageBitmap} gehalten — jeder Reglerschritt zeichnet daraus neu, ohne
 * erneutes Dekodieren und **ohne JPEG**. Kodiert wird erst beim Export.
 *
 * Der Zuschnitt-Rahmen braucht dagegen eine Bild-URL; sie entsteht nur beim
 * Öffnen und bei jeder groben Drehung, nicht bei Reglerbewegungen. Original,
 * Anzeigebild und Vorschau liegen in je einem Teil-Composable mit
 * gemeinsamem Lade-/Fehlerzustand.
 *
 * @param render - zentrale Render-Pipeline
 */
export function useEditPreview(render: ImageRenderService = new ImageRenderService()): EditPreview {
  const feedback = usePreviewFeedback();
  const source = useEditSource(feedback);
  const display = useEditDisplay(render, feedback, source.source);
  const result = useResultPreview(render, feedback, source.bitmap);

  function release(): void {
    source.release();
    display.release();
    result.release();
    feedback.error.value = null;
  }

  onScopeDispose(release);

  return {
    displayUrl: display.displayUrl,
    previewCanvas: result.previewCanvas,
    isRendering: feedback.isRendering,
    error: feedback.error,
    async load(blob: Blob): Promise<void> {
      release();
      await source.load(blob);
    },
    updateDisplay: display.updateDisplay,
    updatePreview: result.updatePreview,
    displayBlob: display.displayBlob,
    release,
  };
}
