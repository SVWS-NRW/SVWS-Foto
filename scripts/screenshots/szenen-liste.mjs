import { beruhige, oeffne, waehle } from './hilfen.mjs';

/** Kapitel 4 und 5: Arbeitsbereich mit Klassenliste, dann alle Schüler mit geöffnetem Statusfilter. */
export async function szenenListe({ page, shot }) {
  await waehle(page, 'Klasse', '5a');
  await beruhige(page);
  await page.getByRole('row', { name: /Sonnenschein/ }).click();
  await beruhige(page);
  await shot('04-oberflaeche');

  await page.getByRole('button', { name: 'Filter löschen' }).click();
  await page.getByRole('button', { name: 'Alle Schüler' }).click();
  await oeffne(page, 'Status');
  await page.getByRole('option', { name: 'beurlaubt' }).click();
  await page.getByRole('option', { name: 'ehemalig' }).click();
  await beruhige(page);
  await shot('05-schuelerliste-filter');
  await page.keyboard.press('Escape');
}
