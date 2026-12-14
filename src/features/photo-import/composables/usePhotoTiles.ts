import { onScopeDispose } from 'vue';
import { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import { THUMBNAIL_SIZE } from '../services/photo-thumbnail.service';
import { PhotoTileCache } from '../services/photo-tile-cache.service';
import { PhotoTileFactoryService } from '../services/photo-tile-factory.service';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import type { PersonPhotoItem } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { PhotoFile } from '@/shared/types/photo-file.types';

export type { PersonPhotoRef } from '../types/photo-import.types';

interface TilesDeps {
  render?: ImageRenderService | undefined;
}

/** Rückgabe von {@link usePhotoTiles}. */
export interface PhotoTiles {
  /** Baut die Import-Kacheln (verwirft den bisherigen Bestand). */
  buildImportTiles(fotos: readonly PhotoFile[], thumbs: ReadonlyMap<string, Blob>): PhotoTileViewModel[];
  /** Baut die Bearbeiten-Kacheln, alphabetisch nach Nachname, Vorname. */
  buildStudentTiles(
    items: readonly PersonPhotoItem[],
    thumbs: ReadonlyMap<string, Blob>
  ): PhotoTileViewModel[];
  /** Liefert das Originalbild einer Kachel (für den Editor). */
  getOriginalBlob(fileName: string): Blob | null;
  /** Liefert die aktuelle Bearbeitung einer Kachel (für das Wieder-Öffnen). */
  getEdit(fileName: string): PhotoEdit | null;
  /**
   * Übernimmt eine Bearbeitung samt editierter Vorschau. Gerendert wird
   * **vor** dem Merken — scheitert es, bleibt die Kachel unverändert.
   *
   * @throws {ImageError} wenn das Bild nicht gerendert werden kann
   */
  applyEdit(fileName: string, edit: PhotoEdit): Promise<void>;
  /** Setzt die Bearbeitung einer Kachel auf den Urzustand zurück. */
  resetEdit(fileName: string): void;
  /**
   * Rechnet die Bearbeitungen erst beim Speichern auf die Originale, und zwar
   * gleich auf die Zielgröße — sonst läge je bearbeitetem Foto ein
   * vollaufgelöstes JPEG im Speicher.
   *
   * @throws {ImageError} wenn ein bearbeitetes Foto nicht gerendert werden kann
   */
  buildEffectiveFiles(targetSize: number): Promise<Map<string, PhotoFile>>;
  /** Verwirft alle geladenen Kacheln, Bearbeitungen und Vorschau-URLs. */
  clear(): void;
  /** Gibt einzelne Kacheln frei (geschriebene Fotos verschwinden aus der Ansicht). */
  release(fileNames: readonly string[]): void;
}

interface TilesContext {
  readonly render: ImageRenderService;
  readonly staging: ReturnType<typeof usePhotoStagingStore>;
  readonly cache: PhotoTileCache;
  readonly factory: PhotoTileFactoryService;
}

/**
 * Die gemeinsame Foto-Pipeline beider Arbeitsmodi (Import und Bearbeiten).
 *
 * Originale, Bearbeitungen und Vorschau-URLs hält der {@link PhotoTileCache};
 * die URLs werden beim Verlassen des Scopes freigegeben. Kennt weder
 * Ordner-Import noch SVWS-API und ist dadurch unabhängig von beiden testbar.
 */
export function usePhotoTiles(deps: TilesDeps = {}): PhotoTiles {
  const ctx: TilesContext = {
    render: deps.render ?? new ImageRenderService(),
    staging: usePhotoStagingStore(),
    cache: new PhotoTileCache(),
    factory: new PhotoTileFactoryService(),
  };
  onScopeDispose(() => ctx.cache.revokeAll());

  return {
    buildImportTiles: (fotos, thumbs) => buildImportTiles(ctx, fotos, thumbs),
    buildStudentTiles: (items, thumbs) => buildStudentTiles(ctx, items, thumbs),
    getOriginalBlob: (fileName) => ctx.cache.original(fileName)?.blob ?? null,
    getEdit: (fileName) => ctx.cache.edit(fileName),
    applyEdit: (fileName, edit) => applyEdit(ctx, fileName, edit),
    resetEdit: (fileName) => resetEdit(ctx, fileName),
    buildEffectiveFiles: (targetSize) => buildEffectiveFiles(ctx, targetSize),
    clear: () => ctx.cache.reset(),
    release: (fileNames) => ctx.cache.release(fileNames),
  };
}

function buildImportTiles(
  ctx: TilesContext,
  fotos: readonly PhotoFile[],
  thumbs: ReadonlyMap<string, Blob>
): PhotoTileViewModel[] {
  ctx.cache.reset();
  return fotos.map((foto) =>
    ctx.factory.importTile(foto, ctx.cache.register(foto, thumbs.get(foto.fileName)))
  );
}

function buildStudentTiles(
  ctx: TilesContext,
  items: readonly PersonPhotoItem[],
  thumbs: ReadonlyMap<string, Blob>
): PhotoTileViewModel[] {
  ctx.cache.reset();
  return ctx.factory
    .sortedByName(items)
    .map(({ file, student }) =>
      ctx.factory.personTile(file, student, ctx.cache.register(file, thumbs.get(file.fileName)))
    );
}

function resetEdit(ctx: TilesContext, fileName: string): void {
  const original = ctx.cache.clearEdit(fileName);
  if (original !== undefined) {
    ctx.staging.updateTilePreview(fileName, original, false);
  }
}

async function applyEdit(ctx: TilesContext, fileName: string, edit: PhotoEdit): Promise<void> {
  const original = ctx.cache.original(fileName);
  if (original === undefined) {
    return;
  }
  const blob = await ctx.render.renderToBlob(original.blob, edit, THUMBNAIL_SIZE);
  ctx.staging.updateTilePreview(fileName, ctx.cache.setEdit(fileName, edit, blob), true);
}

async function buildEffectiveFiles(ctx: TilesContext, targetSize: number): Promise<Map<string, PhotoFile>> {
  const effective = ctx.cache.allFiles();
  for (const [fileName, edit] of ctx.cache.editEntries()) {
    const original = ctx.cache.original(fileName);
    if (original !== undefined) {
      effective.set(fileName, {
        fileName,
        blob: await ctx.render.renderToBlob(original.blob, edit, targetSize),
      });
    }
  }
  return effective;
}
