import { beruhige, fuelleAnmeldung } from './hilfen.mjs';

/** Kapitel 3 und 14: Anmeldung und eine Fehlermeldung; endet angemeldet im Arbeitsbereich. */
export async function szenenAnmeldung({ page, shot }) {
  await page.getByLabel('Serveradresse').waitFor();
  // Die gespeicherten Verbindungsdaten werden asynchron vorbelegt; erst danach tippen.
  await beruhige(page);
  await fuelleAnmeldung(page, 'geheim', false);
  await page.getByLabel('Serveradresse').blur();
  await shot('03-anmeldung');

  await fuelleAnmeldung(page, 'falsches-kennwort', true);
  await page.getByRole('alert').waitFor({ timeout: 8000 });
  await shot('14-fehlerbehebung');

  await fuelleAnmeldung(page, 'admin', true);
  await page.getByRole('button', { name: 'Abmelden' }).waitFor();
  await beruhige(page);
}
