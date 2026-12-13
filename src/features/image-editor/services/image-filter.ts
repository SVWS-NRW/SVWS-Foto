import { normalizeAdjustment } from '@/shared/utils/crop-invariants';
import type { PhotoEdit } from '@/shared/types/photo-edit.types';

/** Zeichenkette für „keine Filterung“ — der Wert, den Canvas und CSS erwarten. */
const NO_FILTER = 'none';

/**
 * Umrechnung Reglerwert → Filterfaktor: `-100 → 0`, `0 → 1`, `+100 → 2`.
 *
 * Für alle drei Korrekturen dieselbe Formel, damit die Regler sich gleich
 * anfühlen und der Mittelwert exakt der unveränderten Darstellung entspricht.
 */
function factorOf(value: number): number {
  return 1 + normalizeAdjustment(value) / 100;
}

/** Auf drei Nachkommastellen gekürzt, damit keine Fließkomma-Reste entstehen. */
function format(factor: number): string {
  return String(Number(factor.toFixed(3)));
}

/**
 * Berechnet die Filter-Zeichenkette für Helligkeit, Kontrast und Sättigung —
 * die **einzige** Stelle, an der Reglerwerte in Filterwerte übersetzt werden.
 *
 * Das Ergebnis ist die Zeichenkette für `CanvasRenderingContext2D.filter` (und
 * damit zugleich gültiges CSS). Angewendet wird sie **nur** im Renderer: der
 * Zuschnitt-Rahmen zeigt das Bild unverändert, die Bearbeitung sieht man
 * ausschließlich in der Ergebnis-Vorschau.
 *
 * Schärfe und Farbtemperatur sind **nicht** enthalten: dafür gibt es keine
 * Filterfunktion: sie laufen im Pixel-Durchlauf (`applyPixelAdjustments`).
 *
 * @param edit - Bearbeitungsparameter
 * @returns z. B. `brightness(1.2) contrast(0.9)`, oder `none` ohne Korrektur
 */
export function calculateCanvasFilter(edit: PhotoEdit): string {
  const parts: string[] = [];
  const brightness = factorOf(edit.brightness);
  const contrast = factorOf(edit.contrast);
  const saturation = factorOf(edit.saturation);

  if (brightness !== 1) {
    parts.push(`brightness(${format(brightness)})`);
  }
  if (contrast !== 1) {
    parts.push(`contrast(${format(contrast)})`);
  }
  if (saturation !== 1) {
    parts.push(`saturate(${format(saturation)})`);
  }
  return parts.length === 0 ? NO_FILTER : parts.join(' ');
}
