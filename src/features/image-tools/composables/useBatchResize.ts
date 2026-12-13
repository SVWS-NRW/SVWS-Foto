import { BatchResizeService } from '../services/batch-resize.service';
import { useBatchResizePlan, type BatchResizePlan } from './useBatchResizePlan';
import { useBatchResizeRun, type BatchResizeRun } from './useBatchResizeRun';
import { useBatchResizeSelection, type BatchResizeSelection } from './useBatchResizeSelection';

/** Rückgabe von {@link useBatchResize}. */
export interface BatchResize
  extends
    Pick<BatchResizeSelection, 'sourceFolder' | 'targetFolder'>,
    Pick<BatchResizePlan, 'count' | 'konflikte'>,
    BatchResizeRun {
  /** Wählt Quelle bzw. Ziel und bestimmt danach den Plan neu; ein Abbruch ändert nichts. */
  chooseFolder(role: 'source' | 'target'): Promise<void>;
  /** Verwirft die Auswahl (beim Schließen des Dialogs). */
  reset(): void;
}

/**
 * Orchestriert die Stapel-Verkleinerung: Quell- und Zielordner wählen und den
 * Lauf mit Fortschrittsanzeige ausführen.
 *
 * Das gewählte Ziel bleibt über mehrere Läufe erhalten, bis ein anderes gewählt
 * oder {@link BatchResize.reset} aufgerufen wird.
 *
 * @param service - Verkleinerungslogik (vor allem für Tests austauschbar)
 */
export function useBatchResize(service: BatchResizeService = new BatchResizeService()): BatchResize {
  const selection = useBatchResizeSelection();
  const plan = useBatchResizePlan(service, selection);
  const runner = useBatchResizeRun(service, selection, () => plan.update());

  return {
    sourceFolder: selection.sourceFolder,
    targetFolder: selection.targetFolder,
    chooseFolder: async (role): Promise<void> => {
      if (await selection.chooseFolder(role)) {
        await plan.update();
      }
    },
    konflikte: plan.konflikte,
    count: plan.count,
    ...runner,
    reset: (): void => {
      selection.clear();
      plan.clear();
      runner.result.value = null;
    },
  };
}
