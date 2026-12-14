import { beruhige, waehle } from './hilfen.mjs';

/** Kapitel 10, 6 (Bearbeiten) und 9: speichern, gespeicherte Fotos bearbeiten, Webcam. */
export async function szenenSpeichern({ page, shot }) {
  await page.getByRole('button', { name: /In Datenbank übertragen/ }).click();
  await beruhige(page);
  await shot('10-speichern');

  // Die Erfolgsmeldung ausblenden, falls sie noch steht.
  await page
    .locator('.p-toast-close-button')
    .click({ timeout: 1000 })
    .catch(() => undefined);
  await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
  await page.getByRole('button', { name: 'Fotos laden' }).click();
  await beruhige(page);
  await shot('06-fotos-importieren-bearbeiten');

  await page.getByRole('button', { name: 'Importieren', exact: true }).click();
  await waehle(page, 'Bildimport.txt (automatisch)', 'Webcam-Aufnahme');
  await page.getByRole('row', { name: /Butterblume/ }).click();
  await beruhige(page);
  await shot('09-webcam');
  await page.getByRole('button', { name: 'Aufnehmen' }).click();
  await beruhige(page);
  await shot('09-webcam-aufnahme');
}
