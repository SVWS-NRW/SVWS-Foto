import { ref, type Ref } from 'vue';
import type { ImageRenderService } from '../services/image-render.service';
import type { Rotation } from '@/shared/types/photo-edit.types';
import type { PreviewFeedback } from './usePreviewFeedback';

/** Rückgabe von {@link useEditDisplay}. */
export interface EditDisplay {
  /** Quelle des Zuschnitt-Rahmens: das grob gedrehte Bild. */
  readonly displayUrl: Ref<string | null>;
  /**
   * Baut die Quelle des Zuschnitt-Rahmens auf. Ohne Drehung ist das das
   * Original selbst — dann fällt kein Rendern an.
   *
   * @param rotation - grobe Drehung im Uhrzeigersinn
   */
  updateDisplay(rotation: Rotation): Promise<void>;
  /** Das gerade angezeigte Bild — Eingabe der Gesichtserkennung. */
  displayBlob(): Blob | null;
  /** Gibt die Objekt-URL frei; ein laufender Aufbau gilt als überholt. */
  release(): void;
}

/**
 * Das Anzeigebild des Zuschnitt-Rahmens. Es braucht eine Bild-URL; sie
 * entsteht nur beim Öffnen und bei jeder groben Drehung, nicht bei
 * Reglerbewegungen.
 *
 * @param render - zentrale Render-Pipeline
 * @param feedback - geteilter Lade-/Fehlerzustand
 * @param source - liefert das geladene Original
 */
export function useEditDisplay(
  render: ImageRenderService,
  feedback: PreviewFeedback,
  source: () => Blob | null
): EditDisplay {
  const shown: Shown = { url: ref<string | null>(null), blob: null };
  let displayRun = 0;

  return {
    displayUrl: shown.url,
    async updateDisplay(rotation: Rotation): Promise<void> {
      const run = ++displayRun;
      revoke(shown);
      const original = source();
      if (original === null) {
        return;
      }
      feedback.isRendering.value = true;
      try {
        const blob = rotation === 0 ? original : await render.renderRotated(original, rotation);
        if (run !== displayRun) {
          return;
        }
        shown.blob = blob;
        shown.url.value = URL.createObjectURL(blob);
      } catch (cause: unknown) {
        feedback.report(cause, run === displayRun, 'encode');
      } finally {
        if (run === displayRun) {
          feedback.isRendering.value = false;
        }
      }
    },
    displayBlob: () => shown.blob,
    release(): void {
      displayRun += 1;
      revoke(shown);
    },
  };
}

/** Das angezeigte Bild samt seiner Objekt-URL. */
interface Shown {
  readonly url: Ref<string | null>;
  blob: Blob | null;
}

/** Gibt die Objekt-URL frei und vergisst das angezeigte Bild. */
function revoke(shown: Shown): void {
  if (shown.url.value !== null) {
    URL.revokeObjectURL(shown.url.value);
    shown.url.value = null;
  }
  shown.blob = null;
}
