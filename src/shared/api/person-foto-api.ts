import type { PersonFoto } from '@/shared/types/domain.types';

/** Minimal-Patch für das Foto einer Person (`foto = null` löscht es). */
export interface PersonFotoPatch {
  readonly id: number;
  readonly foto: PersonFoto;
}

/**
 * Was SVWS Foto von einer Personenquelle braucht — mehr nicht.
 *
 * Schüler und Lehrkräfte führen ihr Bild auf dieselbe Weise (Base64 in den
 * Stammdaten), unterscheiden sich aber im Endpunkt und in einer Eigenschaft,
 * die niemand wegdiskutieren kann: **Für Lehrkräfte gibt es keinen
 * Sammel-PATCH.** Deshalb gehört {@link PersonFotoApi.chunkSize} in den
 * Vertrag; sie ist nicht Geschmackssache des Aufrufers, sondern eine Eigenschaft
 * der Schnittstelle.
 *
 * Das **Laden der Liste** ist bewusst nicht Teil dieses Vertrags: Die
 * Auswahlliste eines Abschnitts und die Lehrerliste haben verschiedene Formen
 * und verschiedene Kataloge. Ein gemeinsamer Nenner wäre eine Erfindung.
 */
export interface PersonFotoApi {
  /**
   * Wie viele Fotos in **einem** Schreibvorgang zusammengefasst werden dürfen.
   * Bei Schülern ein Block (Sammel-PATCH), bei Lehrkräften genau eines.
   */
  readonly chunkSize: number;

  /** Liest das gespeicherte Foto einer Person. */
  getFoto(id: number): Promise<PersonFoto>;

  /**
   * Liest die gespeicherten Fotos mehrerer Personen.
   *
   * @returns Zuordnung ID -> Base64-JPG; wer kein Foto hat, fehlt in der Map
   */
  getFotos(ids: readonly number[]): Promise<Map<number, string>>;

  /** Liest, an welchen der übergebenen Personen ein Foto hängt. */
  getPersonIdsWithPhoto(ids: readonly number[]): Promise<number[]>;

  /** Speichert oder löscht das Foto einer einzelnen Person. */
  patchFoto(patch: PersonFotoPatch): Promise<void>;

  /**
   * Speichert die Fotos mehrerer Personen.
   *
   * @remarks Bei Schülern ein Aufruf ohne Teilerfolg; bei Lehrkräften eine
   *          Folge von Einzelaufrufen, die beim ersten Fehlschlag abbricht —
   *          bereits geschriebene Bilder bleiben dann geschrieben.
   */
  patchFotosBatch(patches: readonly PersonFotoPatch[]): Promise<void>;
}
