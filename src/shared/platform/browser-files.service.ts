import { DirectoryFolderWriter } from './directory-folder-writer.service';
import { isAbortError } from './is-abort-error';
import type { FolderWriter, PickedFolder, PlatformFiles } from './platform.types';
import { triggerDownload } from './trigger-download';
import { ZipFolderWriter } from './zip-folder-writer.service';

type DirectoryPicker = (options?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
type SavePicker = (options?: { suggestedName?: string }) => Promise<FileSystemFileHandle>;
/** Lesbares Verzeichnis-Handle; `values()` fehlt in den DOM-Typen. */
interface ReadableDirectory {
  readonly name: string;
  values(): AsyncIterable<{ kind: string; getFile?: () => Promise<File> }>;
}
interface RawFolder {
  readonly name: string;
  readonly files: File[];
}

/** Dateizugriff im Browser: File System Access API, wo vorhanden, sonst Eingabefeld bzw. ZIP-/Direkt-Download. */
export class BrowserFilesService implements PlatformFiles {
  /** Lässt einen Ordner wählen und liefert alle Dateien der obersten Ebene, ungefiltert. */
  async pickPhotoFolder(): Promise<PickedFolder | null> {
    const picker = this.directoryPicker();
    const picked = picker === undefined ? await this.pickViaInput() : await this.pickViaApi(picker);
    return picked === null ? null : { name: picked.name, files: picked.files };
  }

  /** Öffnet einen Zielordner; ohne API ein ZIP-Writer. `null` bei Abbruch. */
  async openFolderWriter(suggestedName: string): Promise<FolderWriter | null> {
    const picker = this.directoryPicker();
    if (picker === undefined) {
      return new ZipFolderWriter(suggestedName);
    }
    try {
      return new DirectoryFolderWriter(await picker({ mode: 'readwrite' }));
    } catch (cause: unknown) {
      if (isAbortError(cause)) {
        return null;
      }
      throw cause;
    }
  }

  /** Speichert eine Datei per Speichern-Dialog oder als Download. */
  async saveFile(suggestedName: string, data: Blob): Promise<boolean> {
    const picker = (globalThis as { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
    if (typeof picker !== 'function') {
      triggerDownload(suggestedName, data);
      return true;
    }
    try {
      const handle = await picker.call(globalThis, { suggestedName });
      const writable = await handle.createWritable();
      await writable.write(data);
      await writable.close();
      return true;
    } catch (cause: unknown) {
      if (isAbortError(cause)) {
        return false;
      }
      throw cause;
    }
  }

  private directoryPicker(): DirectoryPicker | undefined {
    const picker = (globalThis as { showDirectoryPicker?: DirectoryPicker }).showDirectoryPicker;
    return typeof picker === 'function' ? picker.bind(globalThis) : undefined;
  }

  private async pickViaApi(picker: DirectoryPicker): Promise<RawFolder | null> {
    try {
      const handle = (await picker({ mode: 'read' })) as unknown as ReadableDirectory;
      const files: File[] = [];
      for await (const entry of handle.values()) {
        if (entry.kind === 'file' && entry.getFile !== undefined) {
          files.push(await entry.getFile());
        }
      }
      return { name: handle.name, files };
    } catch (cause: unknown) {
      if (isAbortError(cause)) {
        return null;
      }
      throw cause;
    }
  }

  private pickViaInput(): Promise<RawFolder | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.multiple = true;
      input.setAttribute('webkitdirectory', '');
      input.hidden = true;
      // Eingehängt lassen, bis der Dialog fertig ist: Firefox verliert bei einem losgelösten
      // Eingabefeld sonst gelegentlich das Ergebnis (weder „change“ noch „cancel“ kommt an).
      document.body.appendChild(input);
      const finish = (folder: RawFolder | null): void => {
        input.remove();
        resolve(folder);
      };
      input.addEventListener('change', () => {
        const chosen = input.files ? Array.from(input.files) : [];
        const first = chosen[0]?.webkitRelativePath?.split('/')[0] ?? '';
        // Auch ein Ordner, der nur Unterordner enthält, ist eine Auswahl: Die App meldet dann,
        // dass keine passenden Bilder darin liegen, statt stillschweigend nichts zu tun.
        finish(chosen.length > 0 ? { name: first, files: chosen.filter(isTopLevel) } : null);
      });
      input.addEventListener('cancel', () => finish(null));
      input.click();
    });
  }
}

/** Nur Dateien der obersten Ebene (`ordner/datei`); ohne Pfadangabe zählt die Datei als oberste Ebene. */
function isTopLevel(file: File): boolean {
  const path = file.webkitRelativePath;
  return !path || path.split('/').length === 2;
}
