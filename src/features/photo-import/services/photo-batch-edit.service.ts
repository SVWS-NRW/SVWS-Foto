import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import type { AutoCropOutcome, FramingStyle } from '@/features/auto-crop/types/auto-crop.types';
import { ImageError } from '@/shared/services/image-error.service';
import {
  createPhotoEdit,
  DEFAULT_ASPECT_RATIO,
  WHOLE_IMAGE,
  type PhotoEdit,
  type Rotation,
} from '@/shared/types/photo-edit.types';
import type { PhotoUprightService } from './photo-upright.service';
import type { PhotoBatchOptions, PhotoBatchResult } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/** Zugriff auf Originale und Bearbeitungen der geladenen Fotos. */
export interface BatchTileAccess {
  getOriginalBlob(fileName: string): Blob | null;
  getEdit(fileName: string): PhotoEdit | null;
  applyEdit(fileName: string, edit: PhotoEdit): Promise<void>;
}

/** Bestimmt den Auto-Zuschnitt eines Bildes. */
export interface BatchCropper {
  computeEditFor(
    blob: Blob,
    aspectRatio: number,
    style: FramingStyle,
    rotation: Rotation
  ): Promise<AutoCropOutcome<PhotoEdit>>;
}

/** Abhängigkeiten des {@link PhotoBatchEditService}. */
export interface BatchEditDeps {
  readonly tiles: BatchTileAccess;
  readonly cropper: BatchCropper;
  readonly upright: PhotoUprightService;
  readonly render: ImageRenderService;
}

type Counters = { -readonly [K in Exclude<keyof PhotoBatchResult, 'errors'>]: PhotoBatchResult[K] };

/**
 * Zwischenstand eines Fotos im Stapellauf. `quelle` ist das Bild, in dessen
 * Pixelraum Erkennung und Ausschnitt rechnen — nach dem Aufrichten also das
 * gedrehte Bild.
 */
interface Step {
  readonly edit: PhotoEdit;
  readonly quelle: Blob;
  readonly rotation: Rotation;
  readonly changed: boolean;
}

/**
 * Stapelbearbeitung der geladenen Fotos: Aufrichten und Auto-Zuschnitt —
 * einzeln oder gemeinsam. Die Tonwerte fasst der Stapellauf nie an.
 *
 * Aufrichten kommt zuerst, denn es ändert den Pixelraum: Der Ausschnitt wird
 * danach auf dem **gedrehten** Bild bestimmt. Sind beide Schritte gewählt,
 * laufen sie nacheinander am selben Foto, und erst danach wird die Bearbeitung
 * **einmal** übernommen — ein Thumbnail-Render statt zweier. Bereits
 * eingestellte Werte bleiben erhalten: Der Zuschnitt ersetzt nur die Geometrie.
 */
export class PhotoBatchEditService {
  constructor(private readonly deps: BatchEditDeps) {}

  /**
   * Führt den Stapellauf aus.
   *
   * @param rows - die Kacheln, über die der Lauf geht
   * @param options - was getan werden soll und auf welchen Kacheln
   * @param onProgress - Fortschritt 0..1
   * @returns Zählwerte je Ausgang und die Fehler je Datei
   */
  async run(
    rows: readonly PhotoTileViewModel[],
    options: PhotoBatchOptions,
    onProgress?: (value: number) => void
  ): Promise<PhotoBatchResult> {
    const errors = new Map<string, string>();
    const counters: Counters = { uprighted: 0, uprightUnknown: 0, cropped: 0, withoutFace: 0 };
    const selection = options.tileIds === undefined ? null : new Set(options.tileIds);
    const all = selection === null ? rows : rows.filter((tile) => selection.has(tile.id));

    for (const [index, tile] of all.entries()) {
      await this.processSafely(tile, options, counters, errors);
      onProgress?.((index + 1) / all.length);
    }
    return { ...counters, errors };
  }

  /** Bearbeitet ein Foto und hält einen Fehler fest, statt den Lauf abzubrechen. */
  private async processSafely(
    tile: PhotoTileViewModel,
    options: PhotoBatchOptions,
    counters: Counters,
    errors: Map<string, string>
  ): Promise<void> {
    const original = this.deps.tiles.getOriginalBlob(tile.fileName);
    if (original === null) {
      errors.set(tile.fileName, 'Die Bilddatei wurde nicht mehr gefunden.');
      return;
    }
    try {
      await this.process(tile, original, options, counters);
    } catch (cause: unknown) {
      const failure = ImageError.from(cause, 'detection');
      console.error(`Stapellauf fehlgeschlagen für ${tile.fileName}:`, failure.cause ?? failure);
      errors.set(tile.fileName, failure.message);
    }
  }

  private async process(
    tile: PhotoTileViewModel,
    original: Blob,
    options: PhotoBatchOptions,
    counters: Counters
  ): Promise<void> {
    const edit = this.deps.tiles.getEdit(tile.fileName) ?? createPhotoEdit();
    let step: Step = { edit, quelle: original, rotation: 0, changed: false };
    if (options.upright) {
      step = await this.upright(step, original, counters);
    }
    if (options.crop) {
      step = await this.crop(step, options.style, counters);
    }
    if (step.changed) {
      await this.deps.tiles.applyEdit(tile.fileName, step.edit);
    }
  }

  /**
   * Richtet ein Querformat auf. Schon hochkant oder quer mit aufrechtem
   * Gesicht: nichts zu tun, und beides ist kein Fehlschlag. Ein Ausschnitt aus
   * dem ungedrehten Bild hat im gedrehten Pixelraum keine Bedeutung mehr — er
   * fällt weg (und wird gleich neu bestimmt, falls auch zugeschnitten wird).
   */
  private async upright(step: Step, original: Blob, counters: Counters): Promise<Step> {
    const richtung = await this.deps.upright.rotationFor(original);
    if (richtung === 'portrait' || richtung === 0) {
      return step;
    }
    if (richtung === null) {
      counters.uprightUnknown += 1;
      return step;
    }
    const quelle = await this.deps.render.renderRotated(original, richtung);
    counters.uprighted += 1;
    const edit = { ...step.edit, rotation: richtung, fineRotation: 0, crop: WHOLE_IMAGE };
    return { edit, quelle, rotation: richtung, changed: true };
  }

  /**
   * Bestimmt den Ausschnitt auf `quelle` — der gefundene Ausschnitt gilt im
   * Pixelraum genau dieses Bildes, deshalb geht die zugehörige Drehung mit.
   * Die Bildkorrekturen bleiben unangetastet.
   */
  private async crop(step: Step, style: FramingStyle, counters: Counters): Promise<Step> {
    const outcome = await this.deps.cropper.computeEditFor(
      step.quelle,
      DEFAULT_ASPECT_RATIO,
      style,
      step.rotation
    );
    if (outcome.status !== 'cropped') {
      counters.withoutFace += 1;
      return step;
    }
    counters.cropped += 1;
    const { rotation, crop, aspectRatio } = outcome.value;
    return {
      ...step,
      edit: { ...step.edit, rotation, fineRotation: 0, crop, aspectRatio },
      changed: true,
    };
  }
}
