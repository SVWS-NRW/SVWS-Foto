import { zipSync } from 'fflate';
import type { FolderWriter } from './platform.types';
import { triggerDownload } from './trigger-download';

/**
 * Sammelt Dateien im Speicher und liefert sie in `finish()` als ZIP-Download
 * (danach ist der Puffer leer, ein weiterer Lauf ist möglich) —
 * der Ersatz für Browser ohne File System Access API (z. B. Firefox).
 */
export class ZipFolderWriter implements FolderWriter {
  private entries: Record<string, Uint8Array> = {};

  /** @param archiveName - Name des Archivs ohne `.zip` */
  constructor(private readonly archiveName: string) {}

  /** Anzeigename: der Name der ZIP-Datei. */
  get name(): string {
    return `${this.archiveName}.zip`;
  }

  /** Ein Archiv hat keinen Bestand, der überschrieben würde. */
  async existingNames(): Promise<readonly string[]> {
    return [];
  }

  /** Merkt die Datei unter ihrem relativen Pfad vor. */
  async writeFile(relativePath: string, data: Blob): Promise<void> {
    this.entries[relativePath] = new Uint8Array(await data.arrayBuffer());
  }

  /** Packt alle Dateien (ohne Neukomprimierung, Fotos sind es schon) und startet den Download. */
  async finish(): Promise<void> {
    const zipped = zipSync(this.entries, { level: 0 });
    triggerDownload(this.name, new Blob([zipped as BlobPart], { type: 'application/zip' }));
    this.entries = {};
  }
}
