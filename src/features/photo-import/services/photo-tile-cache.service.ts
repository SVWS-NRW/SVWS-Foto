import type { PhotoEdit } from '@/shared/types/photo-edit.types';
import type { PhotoFile } from '@/shared/types/photo-file.types';

/**
 * Hält Original-Blobs, nicht-destruktive Bearbeitungen und die Vorschau-
 * Objekt-URLs der geladenen Fotos — getrennt vom Anzeige-Modell der Kacheln.
 *
 * Jede erzeugte Objekt-URL wird hier auch wieder freigegeben; sonst bliebe je
 * Foto ein URL im Speicher, und bei einigen hundert Bildern summiert sich das.
 */
export class PhotoTileCache {
  private readonly files = new Map<string, PhotoFile>();
  private readonly edits = new Map<string, PhotoEdit>();
  private readonly originalUrls = new Map<string, string>();
  private readonly editedUrls = new Map<string, string>();
  private previewUrls: string[] = [];

  /**
   * Merkt sich das Original und erzeugt die Vorschau-URL. Die Vorschau nutzt
   * das kleine Thumbnail; fehlt es (Bild defekt), fällt sie auf das Original
   * zurück.
   *
   * @returns die Vorschau-URL
   */
  register(foto: PhotoFile, thumb: Blob | undefined): string {
    this.files.set(foto.fileName, foto);
    const previewUrl = URL.createObjectURL(thumb ?? foto.blob);
    this.previewUrls.push(previewUrl);
    this.originalUrls.set(foto.fileName, previewUrl);
    return previewUrl;
  }

  /** Das Original einer Kachel. */
  original(fileName: string): PhotoFile | undefined {
    return this.files.get(fileName);
  }

  /** Die aktuelle Bearbeitung einer Kachel oder `null`. */
  edit(fileName: string): PhotoEdit | null {
    return this.edits.get(fileName) ?? null;
  }

  /**
   * Merkt eine Bearbeitung samt neuer Vorschau; die alte bearbeitete Vorschau
   * wird freigegeben.
   *
   * @returns die URL der bearbeiteten Vorschau
   */
  setEdit(fileName: string, edit: PhotoEdit, preview: Blob): string {
    this.edits.set(fileName, edit);
    this.revokeEdited(fileName);
    const url = URL.createObjectURL(preview);
    this.editedUrls.set(fileName, url);
    return url;
  }

  /**
   * Verwirft die Bearbeitung einer Kachel.
   *
   * @returns die URL der unbearbeiteten Vorschau (falls bekannt)
   */
  clearEdit(fileName: string): string | undefined {
    this.edits.delete(fileName);
    this.revokeEdited(fileName);
    return this.originalUrls.get(fileName);
  }

  /** Eine Kopie aller Originale (Dateiname → Foto). */
  allFiles(): Map<string, PhotoFile> {
    return new Map(this.files);
  }

  /** Alle Bearbeitungen (Dateiname → Bearbeitung). */
  editEntries(): IterableIterator<[string, PhotoEdit]> {
    return this.edits.entries();
  }

  /** Gibt einzelne Kacheln frei — Original, Bearbeitung und beide Vorschau-URLs. */
  release(fileNames: readonly string[]): void {
    for (const fileName of fileNames) {
      this.revokeEdited(fileName);
      const url = this.originalUrls.get(fileName);
      if (url !== undefined) {
        URL.revokeObjectURL(url);
        this.previewUrls = this.previewUrls.filter((entry) => entry !== url);
        this.originalUrls.delete(fileName);
      }
      this.files.delete(fileName);
      this.edits.delete(fileName);
    }
  }

  /** Leert alles und gibt sämtliche Vorschau-URLs frei. */
  reset(): void {
    this.revokeAll();
    this.files.clear();
    this.edits.clear();
  }

  /** Gibt sämtliche Vorschau-URLs frei (Originale und Bearbeitungen bleiben). */
  revokeAll(): void {
    this.previewUrls.forEach((url) => URL.revokeObjectURL(url));
    this.editedUrls.forEach((url) => URL.revokeObjectURL(url));
    this.previewUrls = [];
    this.editedUrls.clear();
    this.originalUrls.clear();
  }

  private revokeEdited(fileName: string): void {
    const url = this.editedUrls.get(fileName);
    if (url !== undefined) {
      URL.revokeObjectURL(url);
      this.editedUrls.delete(fileName);
    }
  }
}
