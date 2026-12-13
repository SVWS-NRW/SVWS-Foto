import { PhotoTileFactoryService } from '../services/photo-tile-factory.service';
import type { PhotoImportContext } from './usePhotoImportContext';
import type { PersonPhotoRef } from '../types/photo-import.types';
import type { PhotoFile } from '@/shared/types/photo-file.types';

/** Laden der Fotos beider Arbeitsmodi (Teil von `usePhotoImport`). */
export interface PhotoImportLoading {
  /** Öffnet den Ordner (nativ oder im Browser), liest ihn ein und wendet den Modus an. */
  selectAndReadFolder(): Promise<void>;
  /**
   * Bearbeiten-Modus: lädt die in SVWS gespeicherten Fotos der übergebenen
   * (in der Regel gefilterten) Personen als bereits „ihrer“ Person
   * zugeordnete Kacheln.
   *
   * @param students - Personen, deren gespeicherte Fotos geladen werden sollen
   */
  loadPersonPhotos(students: readonly PersonPhotoRef[]): Promise<void>;
}

const factory = new PhotoTileFactoryService();

/**
 * Laden aus dem Ordner bzw. vom Server.
 *
 * @param ctx - gemeinsamer Kontext von `usePhotoImport`
 * @param applyMode - wendet nach dem Einlesen die automatische Zuordnung an
 */
export function usePhotoImportLoading(ctx: PhotoImportContext, applyMode: () => void): PhotoImportLoading {
  return {
    // Roh-Ursache in die Konsole, damit ein Berechtigungs-/Pfadfehler in den
    // DevTools eindeutig erkennbar ist.
    selectAndReadFolder: () =>
      whileLoading(ctx, 'Ordner konnte nicht geöffnet oder gelesen werden:', async () => {
        const contents = await ctx.reader.openFolder();
        if (contents === null) {
          return;
        }
        ctx.state.folder.value = contents;
        const thumbs = await thumbnailsFor(ctx, contents.fotos);
        ctx.assignment.setTiles(ctx.tiles.buildImportTiles(contents.fotos, thumbs));
        applyMode();
      }),
    loadPersonPhotos: (students) =>
      whileLoading(ctx, 'Schülerfotos konnten nicht geladen werden:', async () => {
        const fotos = await ctx.api.getFotos(students.map((student) => student.id));
        const items = factory.personItems(students, fotos);
        const thumbs = await thumbnailsFor(
          ctx,
          items.map((item) => item.file)
        );
        ctx.assignment.setTiles(ctx.tiles.buildStudentTiles(items, thumbs));
      }),
  };
}

/** Erzeugt die Vorschauen und meldet den Fortschritt. */
function thumbnailsFor(ctx: PhotoImportContext, fotos: readonly PhotoFile[]): Promise<Map<string, Blob>> {
  ctx.state.previewProgress.value = 0;
  return ctx.thumbnails.generate(fotos, (value) => (ctx.state.previewProgress.value = value));
}

/**
 * Rahmen eines Ladevorgangs: beschäftigt-Anzeige, Fehler sichtbar machen statt
 * verschlucken, Vorschau-Fortschritt am Ende auf „fertig“.
 */
async function whileLoading(
  ctx: PhotoImportContext,
  label: string,
  work: () => Promise<void>
): Promise<void> {
  const { state } = ctx;
  state.errorMessage.value = null;
  state.isBusy.value = true;
  try {
    await work();
  } catch (cause: unknown) {
    console.error(label, cause);
    state.errorMessage.value = ctx.errors.toMessage(cause);
  } finally {
    state.isBusy.value = false;
    state.previewProgress.value = 1;
  }
}
