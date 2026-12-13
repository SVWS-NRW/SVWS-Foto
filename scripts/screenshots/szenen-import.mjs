import { beruhige, leseOrdner, waehle } from './hilfen.mjs';

/** Kapitel 6 und 7: Ordner einlesen, automatisch zuordnen. */
export async function szenenImport({ page, shot, importOrdner }) {
  await page.getByRole('button', { name: 'Filter löschen' }).click();
  await page.getByRole('button', { name: 'Alle Schüler' }).click();
  await beruhige(page);
  await leseOrdner(page, importOrdner);
  await shot('06-fotos-importieren');

  await waehle(page, 'Manuell zuordnen', 'Bildimport.txt (automatisch)');
  await leseOrdner(page, importOrdner);
  await shot('07-zuordnen');

  // Eine Schülerin markieren, dann per Rechtsklick das nicht zugeordnete Foto zuweisen.
  await page.getByRole('row', { name: /Eisbecher/ }).click();
  await page.getByRole('img', { name: 'Unbekannt_01.jpg' }).click({ button: 'right' });
  await page.waitForTimeout(400);
  await shot('07-zuordnen-kontextmenue');
  await page.keyboard.press('Escape');

  await page.getByRole('img', { name: 'Himbeere, Hanna' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Foto bearbeiten…' }).click();
  await page.getByRole('dialog').waitFor();
  await beruhige(page);
  await shot('08-foto-editor');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Verkleinern' }).click();
  await page.getByRole('dialog').waitFor();
  await shot('11-verkleinern');
  await page.keyboard.press('Escape');

  // Überblick (Kapitel 1): eine zugeordnete Schülerin markieren, das neue Foto erscheint im Kopf.
  await page.getByRole('row', { name: /Himbeere/ }).click();
  await beruhige(page);
  await shot('01-einfuehrung');
}
