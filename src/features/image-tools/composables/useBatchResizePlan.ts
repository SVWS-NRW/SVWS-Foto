import { ref, type Ref } from 'vue';
import type { BatchResizeService } from '../services/batch-resize.service';
import type { BatchResizeSelection } from './useBatchResizeSelection';

/** Rückgabe von {@link useBatchResizePlan}. */
export interface BatchResizePlan {
  /** Anzahl der Fotos im Quellordner. */
  readonly count: Ref<number>;
  /** Namen, die im Ziel schon vorhanden sind und überschrieben würden. */
  readonly konflikte: Ref<string[]>;
  /** Ermittelt Anzahl der Fotos und die im Ziel schon vorhandenen Namen. */
  update(): Promise<void>;
  /** Verwirft den Plan. */
  clear(): void;
}

/**
 * Hält den Plan der Stapel-Verkleinerung zur aktuellen Ordnerwahl.
 *
 * @param service - Verkleinerungslogik
 * @param selection - gewählte Ordner
 */
export function useBatchResizePlan(
  service: BatchResizeService,
  selection: Pick<BatchResizeSelection, 'source' | 'writer'>
): BatchResizePlan {
  const count = ref(0);
  const konflikte = ref<string[]>([]);
  return {
    count,
    konflikte,
    async update(): Promise<void> {
      const { source, writer } = selection;
      if (source.value === null) {
        return;
      }
      const vorhanden = writer.value === null ? [] : await writer.value.existingNames();
      const plan = service.plan(
        source.value.files.map((file) => file.name),
        vorhanden
      );
      count.value = plan.sourceFiles.length;
      konflikte.value = [...plan.konflikte];
    },
    clear(): void {
      count.value = 0;
      konflikte.value = [];
    },
  };
}
