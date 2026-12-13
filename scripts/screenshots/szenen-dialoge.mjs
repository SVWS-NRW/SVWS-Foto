import { beruhige, schliesseDialog, waehle } from './hilfen.mjs';

/** Kapitel 12, 13 und 15: Einstellungen, Einwilligungsart, Info-Dialog und Lehrermodus. */
export async function szenenDialoge({ page, shot }) {
  // Zurück zur Kachelansicht, damit hinter den Dialogen nicht die Kamera steht.
  await waehle(page, 'Webcam-Aufnahme', 'Manuell zuordnen');
  await beruhige(page);
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('dialog').waitFor();
  await beruhige(page);
  await shot('12-einstellungen');

  await page.getByRole('dialog').locator('.p-select').click();
  await shot('13-einwilligungen-datenschutz');
  await page.keyboard.press('Escape');
  await schliesseDialog(page);

  await page.getByRole('button', { name: 'Über diese Software' }).click();
  await page.getByRole('dialog').waitFor();
  await shot('12-ueber-diese-software');
  await schliesseDialog(page);

  await page.getByRole('button', { name: /Lehrkräfte/ }).click();
  await beruhige(page);
  await page.getByRole('row', { name: /Federkiel/ }).click();
  await beruhige(page);
  await shot('15-lehrermodus');
}
