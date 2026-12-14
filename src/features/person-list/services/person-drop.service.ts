/** Was eine Ablage auf einer Zeile der Personenliste bedeutet. */
export type PersonDrop =
  | { readonly kind: 'webcam'; readonly idPerson: number }
  | { readonly kind: 'tile'; readonly idPerson: number; readonly tileId: string }
  | { readonly kind: 'none' };

/** Was der Webcam-Bereich als Ziehinhalt mitgibt, wenn er ein Standbild zieht. */
const WEBCAM_STILL_PAYLOAD = 'standbild';

/** Die gelesenen Teile eines Drop-Ereignisses — ohne DOM. */
export interface DropPayload {
  /** Wert von `data-person-id` der Zielzeile, sofern es eine gibt. */
  readonly idAttr: string | null | undefined;
  /** Ziehinhalt des Webcam-Typs. */
  readonly webcam: string | undefined;
  /** Ziehinhalt des Kachel-Typs (`application/x-tile-id`). */
  readonly tileId: string | undefined;
}

/**
 * Deutet eine Ablage auf der Personenliste: Die ganze Zeile ist Ablagefläche,
 * gezogen werden Kacheln des Foto-Bereichs oder ein Webcam-Standbild.
 */
export class PersonDropService {
  /**
   * Ein Webcam-Standbild hat Vorrang: Der Webcam-Bereich hält die Aufnahme und
   * führt das Speichern selbst aus, die Liste stellt nur den Wunsch.
   *
   * @param payload - Zielzeile und Ziehinhalte
   */
  interpret(payload: DropPayload): PersonDrop {
    if (!payload.idAttr) {
      return { kind: 'none' };
    }
    const idPerson = Number(payload.idAttr);
    if (payload.webcam === WEBCAM_STILL_PAYLOAD) {
      return { kind: 'webcam', idPerson };
    }
    return payload.tileId ? { kind: 'tile', idPerson, tileId: payload.tileId } : { kind: 'none' };
  }
}
