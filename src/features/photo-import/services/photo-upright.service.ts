import type { ImageRenderService } from '@/features/image-editor/services/image-render.service';
import type { FaceDetectionService } from '@/features/auto-crop/services/face-detection.service';
import { chooseUprightRotation, type UprightCandidate } from '@/features/auto-crop/services/upright-rotation';
import { decodeImage } from '@/shared/utils/decode-image';
import { createPhotoEdit, type Rotation } from '@/shared/types/photo-edit.types';

/**
 * Kantenlänge des Prüfbildes für die Ausrichtung.
 *
 * Das Modell rechnet ohnehin auf 128 px herunter; ein volles 24-MP-Bild zweimal
 * zu drehen wäre reine Verschwendung. 512 px reichen für die Frage „ist hier ein
 * Gesicht?" mit Sicherheit aus.
 */
const UPRIGHT_PROBE_SIZE = 512;

/**
 * Die geprüften Lagen eines Querformats.
 *
 * Die `0` gehört dazu: Ein Querformat muss nicht falsch gehalten worden sein —
 * es kann ein breiter Ausschnitt mit aufrecht stehender Person sein. Dann ist
 * „gar nicht drehen“ die richtige Antwort, und sie gewinnt von selbst.
 */
const UPRIGHT_CANDIDATES: readonly Rotation[] = [0, 90, 270];

/** Ermittelt, wie ein quer liegendes Foto aufzurichten ist. */
export class PhotoUprightService {
  constructor(
    private readonly render: ImageRenderService,
    private readonly detector: FaceDetectionService
  ) {}

  /**
   * Bestimmt die aufrichtende Drehung.
   *
   * Alle Lagen — ungedreht, 90°, 270° — werden **verkleinert** gerendert und dem
   * Gesichtsmodell vorgelegt; entschieden wird in
   * {@link chooseUprightRotation} anhand des Punktwerts. Hochformate werden gar
   * nicht erst geprüft.
   *
   * @param original - unverändertes Foto
   * @returns `'portrait'` (schon hochkant), `0` (quer, aber aufrecht — so
   *          lassen), die aufrichtende Drehung, oder `null`, wenn sich keine
   *          Lage klar genug durchsetzt
   */
  async rotationFor(original: Blob): Promise<Rotation | 'portrait' | null> {
    const bitmap = await decodeImage(original);
    try {
      if (bitmap.width <= bitmap.height) {
        return 'portrait';
      }
      const candidates: UprightCandidate[] = [];
      for (const rotation of UPRIGHT_CANDIDATES) {
        const probe = this.render.renderToCanvas(bitmap, createPhotoEdit({ rotation }), UPRIGHT_PROBE_SIZE);
        const { faces, image } = await this.detector.detectInCanvas(probe);
        candidates.push({ rotation, image, faces });
      }
      return chooseUprightRotation(candidates);
    } finally {
      bitmap.close();
    }
  }
}
