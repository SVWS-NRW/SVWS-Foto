import { normalizeAdjustment } from '@/shared/utils/crop-invariants';
import type { ImageSize, PhotoEdit } from '@/shared/types/photo-edit.types';

/** Maximale Kanalverschiebung des Weißabgleichs bei ±100 (30 %). */
const MAX_CHANNEL_GAIN = 0.3;

/**
 * Wendet die Bildkorrektur an, für die es **keine** Canvas-Filterfunktion gibt:
 * die Farbtemperatur (Weißabgleich).
 *
 * Arbeitet direkt auf den Pixeln des **fertig gerenderten** Bildes, also nach
 * Drehung, Zuschnitt und Skalierung — genau einmal, in Ausgabeauflösung, ohne
 * zusätzliches vollauflösendes Canvas. Reine Rechnung ohne Canvas und ohne Vue,
 * damit vollständig unit-testbar.
 *
 * @param pixels - RGBA-Daten (`ImageData.data`), werden **an Ort und Stelle** verändert
 * @param size - Maße des Bildes, zu dem die Daten gehören
 * @param edit - Bearbeitungsparameter; hier wirkt nur `temperature`
 */
export function applyPixelAdjustments(pixels: Uint8ClampedArray, size: ImageSize, edit: PhotoEdit): void {
  if (pixels.length !== size.width * size.height * 4 || pixels.length === 0) {
    return;
  }
  const temperature = normalizeAdjustment(edit.temperature);
  if (temperature !== 0) {
    applyTemperature(pixels, temperature);
  }
}

/**
 * Weißabgleich als einfache Kanalverschiebung: wärmer hebt Rot an und senkt
 * Blau, kühler umgekehrt. Grün bleibt der Bezugskanal.
 *
 * Bewusst eine Vereinfachung des zweidimensionalen Weißabgleichs auf **eine**
 * Achse — das entspricht dem, was ein Temperaturregler dem Anwender verspricht.
 */
function applyTemperature(pixels: Uint8ClampedArray, temperature: number): void {
  const gain = (temperature / 100) * MAX_CHANNEL_GAIN;
  for (let index = 0; index < pixels.length; index += 4) {
    pixels[index] = (pixels[index] ?? 0) * (1 + gain);
    pixels[index + 2] = (pixels[index + 2] ?? 0) * (1 - gain);
  }
}
