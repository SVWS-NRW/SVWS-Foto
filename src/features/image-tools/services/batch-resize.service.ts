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
    const sortiert = this.reader.sortByFileName(fotos);
    const ziele = this.targetNames(sortiert);
    return {
      sourceFiles: sortiert,
      konflikte: [...ziele.values()].filter((name) => vorhanden.has(name.toLowerCase())),
    };
  }

  /**
   * Zielname je Quelldatei. Geschrieben wird immer JPEG, eine PNG-Datei bekommt
   * deshalb die Endung `.jpg`. Ist der Name schon vergeben (`a.jpg` neben
   * `a.png`), wird `a_png.jpg` daraus.
   */
  targetNames(sourceFiles: readonly string[]): Map<string, string> {
    const isPng = (name: string): boolean => name.toLowerCase().endsWith('.png');
    const vergeben = new Set(sourceFiles.filter((name) => !isPng(name)).map((name) => name.toLowerCase()));
    const ziele = new Map<string, string>();
    for (const name of sourceFiles) {
      if (!isPng(name)) {
        ziele.set(name, name);
        continue;
      }
      const stamm = name.slice(0, -'.png'.length);
      let ziel = `${stamm}.jpg`;
      for (let nummer = 1; vergeben.has(ziel.toLowerCase()); nummer += 1) {
        ziel = `${stamm}_png${nummer === 1 ? '' : nummer}.jpg`;
      }
      vergeben.add(ziel.toLowerCase());
      ziele.set(name, ziel);
    }
    return ziele;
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
    const ziele = this.targetNames(contents.fotos.map((foto) => foto.fileName));

    try {
      for (const [index, foto] of contents.fotos.entries()) {
        try {
          const base64 = await this.scaling.scaleToBase64(foto.blob, targetSize);
          const data = new Blob([this.toBytes(base64)], { type: 'image/jpeg' });
          await writer.writeFile(ziele.get(foto.fileName) ?? foto.fileName, data);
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
