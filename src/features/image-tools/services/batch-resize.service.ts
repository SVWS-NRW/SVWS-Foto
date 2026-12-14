import type { FolderWriter, PickedFolder } from '@/shared/platform/platform.types';
import { ImageScalingService } from '@/shared/services/image-scaling.service';
import { PhotoFolderReaderService } from '@/shared/services/photo-folder-reader.service';

/** Ergebnis eines Stapel-Verkleinerungslaufs. */
export interface BatchResizeResult {
  readonly resized: number;
  /** Dateien, die übersprungen wurden (Dateiname -> Grund). */
  readonly errors: ReadonlyMap<string, string>;
}

/** Vorabprüfung, bevor Dateien geschrieben werden. */
export interface BatchResizePlan {
  readonly sourceFiles: readonly string[];
  /** Dateien, die im Zielverzeichnis bereits existieren und überschrieben würden. */
  readonly konflikte: readonly string[];
}

/**
 * Stapel-Verkleinerung eines ganzen Fotoverzeichnisses (Menü "Fotos
 * verkleinern"), sinnvoll bei mehreren hundert Kamerafotos.
 *
 * @remarks Dieser Service überschreibt nichts ungefragt: {@link BatchResizeService.plan} meldet Konflikte,
 *          die der Anwender bestätigen muss.
 */
export class BatchResizeService {
  constructor(
    private readonly scaling: ImageScalingService = new ImageScalingService(),
    private readonly reader: PhotoFolderReaderService = new PhotoFolderReaderService()
  ) {}

  /**
   * Ermittelt, welche Dateien verkleinert würden und welche davon im
   * Zielverzeichnis bereits existieren.
   *
   * @param sourceFiles - Dateinamen des Quellverzeichnisses
   * @param targetFiles - Dateinamen des Zielverzeichnisses
   */
  plan(sourceFiles: readonly string[], targetFiles: readonly string[]): BatchResizePlan {
    const fotos = sourceFiles.filter((name) => this.reader.isSupportedImage(name));
    const vorhanden = new Set(targetFiles.map((name) => name.toLowerCase()));
    return {
      sourceFiles: this.reader.sortByFileName(fotos),
      konflikte: fotos.filter((name) => vorhanden.has(name.toLowerCase())),
    };
  }

  /**
   * Verkleinert alle Fotos des Quellordners in das Schreibziel und schließt den
   * Lauf ab (beim ZIP-Fallback startet dabei der Download).
   *
   * @param source - der gewählte Quellordner (alle Dateien der obersten Ebene)
   * @param writer - Schreibziel für die verkleinerten Fotos
   * @param targetSize - Länge der längeren Seite in Pixel
   * @param onProgress - optionaler Fortschritts-Callback (0..1)
   */
  async run(
    source: PickedFolder,
    writer: FolderWriter,
    targetSize: number,
    onProgress?: (progress: number) => void
  ): Promise<BatchResizeResult> {
    const contents = await this.reader.buildFromFiles(source.files, source.name);

    const errors = new Map<string, string>();
    let resized = 0;

    try {
      for (const [index, foto] of contents.fotos.entries()) {
        try {
          const base64 = await this.scaling.scaleToBase64(foto.blob, targetSize);
          const data = new Blob([this.toBytes(base64)], { type: 'image/jpeg' });
          await writer.writeFile(foto.fileName, data);
          resized += 1;
        } catch {
          errors.set(foto.fileName, 'Die Datei konnte nicht verkleinert oder geschrieben werden.');
        }
        onProgress?.((index + 1) / contents.fotos.length);
      }
    } finally {
      // Auch bei einem unerwarteten Abbruch nichts Verarbeitetes verlieren.
      await writer.finish();
    }
    return { resized, errors };
  }

  /**
   * Dekodiert Base64-Nutzdaten in Bytes für das Schreiben auf die Platte.
   *
   * @param base64 - Nutzdaten ohne `data:`-Präfix
   */
  toBytes(base64: string): Uint8Array<ArrayBuffer> {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  }
}
