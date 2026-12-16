import { getPlatformFiles } from '@/shared/platform/platform';
import type { PlatformFiles } from '@/shared/platform/platform.types';
import type { PhotoFile } from '@/shared/types/photo-file.types';

/** Unterstützte Bildendungen: JPG/JPEG und PNG. */
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png'] as const;

/** Der Inhalt eines eingelesenen Fotoverzeichnisses. */
export interface FolderContents {
  readonly directory: string;
  readonly fotos: readonly PhotoFile[];
  /** Inhalt der `Bildimport.txt`, falls vorhanden. */
  readonly bildimportTxt: string | null;
  /** Inhalt der `meta.xml`, falls vorhanden. */
  readonly metaXml: string | null;
}

/**
 * Liest ein Fotoverzeichnis samt der optionalen Begleitdateien
 * `Bildimport.txt` und `meta.xml` ein.
 *
 * Die Ordnerauswahl übernimmt der Plattform-Adapter (Browser oder Electron);
 * dieser Service filtert die Bilder und erkennt die Begleitdateien.
 *
 * Die Auswahl-, Sortier- und Erkennungsregeln sind reine Funktionen und
 * dadurch ohne Laufzeitumgebung testbar.
 */
export class PhotoFolderReaderService {
  constructor(private readonly platformFiles: PlatformFiles = getPlatformFiles()) {}

  /**
   * Wählt einen Ordner und liest ihn ein — der einheitliche Einstiegspunkt.
   *
   * @returns der Ordnerinhalt oder `null`, wenn der Anwender abbricht
   */
  async openFolder(): Promise<FolderContents | null> {
    const picked = await this.platformFiles.pickPhotoFolder();
    return picked === null ? null : this.buildFromFiles(picked.files, picked.name);
  }

  /**
   * Baut den Ordnerinhalt aus einer Liste bereits gewählter Dateien. `File`
   * erweitert `Blob` und passt daher direkt in die bestehende Bildpipeline.
   *
   * @param files - alle Dateien der obersten Ordnerebene (ungefiltert)
   * @param directory - Name des Ordners (rein zur Anzeige)
   */
  async buildFromFiles(files: readonly File[], directory = ''): Promise<FolderContents> {
    const bilder = this.sortFiles(files.filter((file) => this.isSupportedImage(file.name)));
    const fotos: PhotoFile[] = bilder.map((file) => ({ fileName: file.name, blob: file }));

    return {
      directory,
      fotos,
      bildimportTxt: await this.readOptionalFile(files, 'Bildimport.txt'),
      metaXml: await this.readOptionalFile(files, 'meta.xml'),
    };
  }

  /** Meldet, ob eine Datei anhand ihrer Endung als Foto gilt. */
  isSupportedImage(dateiname: string): boolean {
    const lowercased = dateiname.toLowerCase();
    return IMAGE_EXTENSIONS.some((extension) => lowercased.endsWith(extension));
  }

  /** Sortiert nach Dateiname. */
  sortByFileName(fileNames: readonly string[]): string[] {
    return [...fileNames].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
  }

  /**
   * Sucht eine Begleitdatei unabhängig von der Groß-/Kleinschreibung.
   *
   * @param fileNames - alle Dateinamen des Verzeichnisses
   * @param wanted - gesuchter Name, z. B. `Bildimport.txt`
   */
  findFile(fileNames: readonly string[], wanted: string): string | null {
    return fileNames.find((name) => name.toLowerCase() === wanted.toLowerCase()) ?? null;
  }

  private sortFiles(files: readonly File[]): File[] {
    return [...files].sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  }

  private async readOptionalFile(files: readonly File[], wanted: string): Promise<string | null> {
    const file = files.find((file) => file.name.toLowerCase() === wanted.toLowerCase());
    return file === undefined ? null : file.text();
  }
}
