import { ref, type Ref } from 'vue';
import type { BatchResizeResult, BatchResizeService } from '../services/batch-resize.service';
import type { BatchResizeSelection } from './useBatchResizeSelection';

/** Rückgabe von {@link useBatchResizeRun}. */
export interface BatchResizeRun {
  readonly progress: Ref<number>;
  readonly isRunning: Ref<boolean>;
  readonly result: Ref<BatchResizeResult | null>;
  /**
   * Führt die Verkleinerung aus; ohne Quelle oder Ziel geschieht nichts.
   *
   * @param targetSize - Länge der längeren Seite in Pixel
   */
  run(targetSize: number): Promise<void>;
}

/**
 * Führt einen Lauf der Stapel-Verkleinerung mit Fortschrittsanzeige aus.
 *
 * @param service - Verkleinerungslogik
 * @param selection - gewählte Ordner
 * @param onFinished - nach dem Lauf abgewartet (Plan neu bestimmen)
 */
export function useBatchResizeRun(
  service: BatchResizeService,
  selection: Pick<BatchResizeSelection, 'source' | 'writer'>,
  onFinished: () => Promise<void>
): BatchResizeRun {
  const progress = ref(1);
  const isRunning = ref(false);
  const result = ref<BatchResizeResult | null>(null);

  async function run(targetSize: number): Promise<void> {
    const { source, writer } = selection;
    if (source.value === null || writer.value === null) {
      return;
    }
    isRunning.value = true;
    progress.value = 0;
    try {
      result.value = await service.run(source.value, writer.value, targetSize, (value) => {
        progress.value = value;
      });
    } finally {
      isRunning.value = false;
      progress.value = 1;
    }
    await onFinished();
  }

  return { progress, isRunning, result, run };
}
