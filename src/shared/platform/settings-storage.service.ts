import type { SettingsStorage } from './platform.types';

/** Einstellungen als JSON in `localStorage`; nie ein Fehler, wenn der Speicher fehlt oder voll ist. */
export class LocalSettingsStorage implements SettingsStorage {
  /** Liefert den gespeicherten Wert oder `undefined` (fehlt/unlesbar). */
  load(key: string): unknown {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? undefined : (JSON.parse(raw) as unknown);
    } catch {
      return undefined;
    }
  }

  /** Speichert den Wert als JSON. */
  save(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Speicher gesperrt oder voll — Einstellung geht verloren, App läuft weiter.
    }
  }

  /** Entfernt den Eintrag. */
  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // siehe save
    }
  }
}
