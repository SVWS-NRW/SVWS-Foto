import type { BatchSaveResult, PhotoBatchResult, PhotoImportMode } from '../types/photo-import.types';

/** Inhalt einer Kurzmeldung (Toast) — unabhängig von der UI-Bibliothek. */
export interface ToastContent {
  readonly severity: 'success' | 'warn';
  readonly summary: string;
  readonly detail: string | undefined;
  readonly life: number;
}

/** Wie lange eine Erfolgs-/Warnmeldung stehen bleibt. */
const TOAST_LIFE_MS = 4000;

/**
 * Anzeige-Regeln des Foto-Bereichs: was sichtbar ist, wann nachgefragt wird
 * und wie Ergebnisse gemeldet werden.
 */
export class PhotoImportViewService {
  /** Webcam-Ansicht nur im Import-Modus; im Bearbeiten-Modus immer die Kachelansicht. */
  isWebcamView(isEdit: boolean, mode: PhotoImportMode): boolean {
    return !isEdit && mode === 'webcam';
  }

  /** Ob es etwas zu verlieren gibt — steuert die Rückfrage beim Zurücksetzen. */
  hasWorkingState(assignedCount: number, editedCount: number, decoupledCount: number): boolean {
    return assignedCount > 0 || editedCount > 0 || decoupledCount > 0;
  }

  /**
   * Ob ein Filterwechsel links die rechte Seite leert: nur im Bearbeiten-Modus
   * mit geladenen Fotos — sonst zeigte sie Fotos einer nicht mehr passenden
   * Auswahl.
   */
  clearsOnFilterChange(isEdit: boolean, tileCount: number): boolean {
    return isEdit && tileCount > 0;
  }

  /** Anzahl der Personen mit gespeichertem Foto (für den Ladehinweis). */
  countWithFoto(rows: readonly { readonly hasFoto: boolean }[]): number {
    return rows.filter((row) => row.hasFoto).length;
  }

  /** Meldung nach dem Sammel-Speichern; Übersprungenes macht sie zur Warnung. */
  saveToast(result: BatchSaveResult): ToastContent {
    const skipped = result.errors.size;
    return {
      severity: skipped === 0 ? 'success' : 'warn',
      summary: `${result.saved} Foto(s) gespeichert`,
      detail: skipped > 0 ? `${skipped} übersprungen` : undefined,
      life: TOAST_LIFE_MS,
    };
  }

  /** Meldung nach einem Stapellauf. */
  batchToast(result: PhotoBatchResult): ToastContent {
    return {
      severity: 'success',
      summary: `${result.uprighted} aufgerichtet, ${result.cropped} zugeschnitten`,
      detail:
        `${result.withoutFace} ohne Gesicht · ${result.uprightUnknown} Richtung unklar · ` +
        `${result.errors.size} Fehler`,
      life: TOAST_LIFE_MS,
    };
  }
}
