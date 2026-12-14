import { ref, type Ref } from 'vue';
import { getPlatformFiles } from '@/shared/platform/platform';
import type { FolderWriter, PickedFolder } from '@/shared/platform/platform.types';

/** Vorschlag für den Namen des Ergebnisses (ZIP-Fallback). */
const SUGGESTED_TARGET_NAME = 'verkleinert';

/** Rückgabe von {@link useBatchResizeSelection}. */
export interface BatchResizeSelection {
  readonly source: Ref<PickedFolder | null>;
  readonly writer: Ref<FolderWriter | null>;
  readonly sourceFolder: Ref<string | null>;
  readonly targetFolder: Ref<string | null>;
  /**
   * Wählt Quelle bzw. Ziel; ein Abbruch ändert nichts.
   *
   * @returns `true`, wenn ein Ordner gewählt wurde
   */
  chooseFolder(role: 'source' | 'target'): Promise<boolean>;
  /** Verwirft beide Ordner. */
  clear(): void;
}

/** Hält Quell- und Zielordner der Stapel-Verkleinerung. */
export function useBatchResizeSelection(): BatchResizeSelection {
  const source = ref<PickedFolder | null>(null);
  const writer = ref<FolderWriter | null>(null);
  const sourceFolder = ref<string | null>(null);
  const targetFolder = ref<string | null>(null);

  async function chooseFolder(role: 'source' | 'target'): Promise<boolean> {
    const files = getPlatformFiles();
    if (role === 'source') {
      const picked = await files.pickPhotoFolder();
      source.value = picked ?? source.value;
      sourceFolder.value = picked?.name ?? sourceFolder.value;
      return picked !== null;
    }
    const opened = await files.openFolderWriter(SUGGESTED_TARGET_NAME);
    writer.value = opened ?? writer.value;
    targetFolder.value = opened?.name ?? targetFolder.value;
    return opened !== null;
  }

  return {
    source,
    writer,
    sourceFolder,
    targetFolder,
    chooseFolder,
    clear(): void {
      source.value = null;
      writer.value = null;
      sourceFolder.value = null;
      targetFolder.value = null;
    },
  };
}
