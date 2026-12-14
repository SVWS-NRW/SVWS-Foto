import type { FolderWriter } from './platform.types';

/** Schreibt in einen vom Anwender gewählten Ordner (File System Access API). */
export class DirectoryFolderWriter implements FolderWriter {
  constructor(private readonly root: FileSystemDirectoryHandle) {}

  /** Name des gewählten Ordners. */
  get name(): string {
    return this.root.name;
  }

  /** Listet die Dateien der obersten Ebene des Zielordners. */
  async existingNames(): Promise<readonly string[]> {
    const names: string[] = [];
    const entries = (
      this.root as unknown as { values(): AsyncIterable<{ kind: string; name: string }> }
    ).values();
    for await (const entry of entries) {
      if (entry.kind === 'file') {
        names.push(entry.name);
      }
    }
    return names;
  }

  /** Legt fehlende Unterordner an und schreibt die Datei. */
  async writeFile(relativePath: string, data: Blob): Promise<void> {
    const parts = relativePath.split('/').filter((part) => part !== '');
    const fileName = parts.pop();
    if (fileName === undefined) {
      throw new Error('Leerer Dateipfad');
    }
    let directory = this.root;
    for (const part of parts) {
      directory = await directory.getDirectoryHandle(part, { create: true });
    }
    const handle = await directory.getFileHandle(fileName, { create: true });
    const writable = await handle.createWritable();
    await writable.write(data);
    await writable.close();
  }

  /** Nichts zu tun — jede Datei ist beim Schreiben bereits abgeschlossen; der Writer bleibt nutzbar. */
  async finish(): Promise<void> {
    // bewusst leer
  }
}
