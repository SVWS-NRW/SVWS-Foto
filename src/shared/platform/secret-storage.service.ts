import type { SecretStorage } from './platform.types';

/** Browser-Variante: speichert bewusst nichts (Geheimnisse gehören nicht in localStorage). */
export class NoopSecretStorage implements SecretStorage {
  /** Im Browser gibt es keinen sicheren Speicher. */
  async isAvailable(): Promise<boolean> {
    return false;
  }

  /** Liefert immer `null`. */
  async get(): Promise<string | null> {
    return null;
  }

  /** Wirkungslos, wirft nie. */
  async set(): Promise<void> {
    // bewusst ohne Wirkung
  }

  /** Wirkungslos, wirft nie. */
  async remove(): Promise<void> {
    // bewusst ohne Wirkung
  }
}
