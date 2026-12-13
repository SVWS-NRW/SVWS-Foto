import { getPlatformFiles } from '@/shared/platform/platform';

/**
 * Lässt den Anwender einen Speicherort wählen und schreibt die Daten dorthin.
 *
 * Der Plattform-Adapter entscheidet, wie: „Speichern unter“-Dialog, wo der
 * Browser ihn kennt, sonst ein Download in den Download-Ordner.
 *
 * @param bytes - Dateiinhalt
 * @param suggestedName - vorgeschlagener Dateiname inklusive Endung
 * @returns `true`, wenn geschrieben wurde; `false` bei Abbruch
 * @throws der Fehler des Dateisystems, wenn das Schreiben scheitert
 */
export async function saveFileAs(bytes: Uint8Array, suggestedName: string): Promise<boolean> {
  // Die Kopie ist nötig: Ein Blob über einen Uint8Array-Ausschnitt hinweg würde
  // den gesamten zugrunde liegenden Puffer mitnehmen.
  const data = new Blob([bytes.slice()], { type: 'image/jpeg' });
  return getPlatformFiles().saveFile(suggestedName, data);
}
