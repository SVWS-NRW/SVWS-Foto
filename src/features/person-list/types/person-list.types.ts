/**
 * Eine Zeile der Personenliste — für Schüler und Lehrkräfte dieselbe Form.
 *
 * Beide Listen zeigen Name, ein unterscheidendes Merkmal und den Fotostatus.
 * Verschieden ist nur, **was** das Merkmal ist; deshalb steht hier ein Feld und
 * nicht zwei, von denen immer eines leer wäre.
 */
export interface PersonRowViewModel {
  readonly id: number;
  readonly nachname: string;
  readonly vorname: string;
  /** Klasse (Schülermodus) bzw. Kürzel (Lehrermodus). */
  readonly merkmal: string;
  /** `true`, wenn in SVWS bereits ein Foto gespeichert ist. */
  readonly hasFoto: boolean;
}
