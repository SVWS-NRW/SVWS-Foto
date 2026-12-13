import { beruhige, leseOrdner, waehle } from './hilfen.mjs';

/** Schließt eine Erfolgsmeldung, falls sie noch steht. */
async function schliesseMeldung(page) {
  await page
    .locator('.p-toast-close-button')
    .click({ timeout: 1000 })
    .catch(() => undefined);
}

/** Schaltet den Personenkreis über den Umschalter in der Kopfzeile. */
async function personenkreis(page, name) {
  await page.locator('.mode-switch').getByRole('button', { name }).click();
}

/** Kapitel 5: Zeilenmenü und Löschdialog der Klasse 5a. */
async function zeileUndLoeschen({ page, shot }) {
  await personenkreis(page, /Schüler/);
  await beruhige(page);
  await waehle(page, 'Klasse', '5a');
  await beruhige(page);

  await page.getByRole('row', { name: /Sonnenschein/ }).click({ button: 'right' });
  await shot('05-zeilenmenue');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Fotos der Filterung löschen…' }).click();
  await page.getByRole('dialog').waitFor();
  await shot('05-fotos-loeschen');
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await page.locator('.p-dialog-mask').waitFor({ state: 'detached' });
}

/** Kapitel 8 und 6: gespeicherte Fotos laden, Stapellauf, ein Foto entkoppeln. */
async function stapelUndEntkoppeln({ page, shot }) {
  await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
  await page.getByRole('button', { name: 'Fotos laden' }).click();
  await beruhige(page);
  await page.getByRole('button', { name: 'Auto-Bearbeitung' }).click();
  await page.getByRole('dialog').waitFor();
  await page.getByLabel(/Querformat aufrichten/).check();
  await page.getByRole('button', { name: 'Starten' }).click();
  await page.getByText(/zugeschnitten ·/).waitFor({ timeout: 60_000 });
  await schliesseMeldung(page);
  await shot('08-stapelverarbeitung');
  await page.getByRole('dialog').locator('.p-dialog-close-button').click();
  await page.locator('.p-dialog-mask').waitFor({ state: 'detached' });

  await page.getByRole('img', { name: 'Tintenfass, Tom' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Foto entkoppeln (löschen)' }).click();
  await page.getByRole('img', { name: 'Sonnenschein, Lia' }).click();
  await beruhige(page);
  await shot('06-entkoppeln');
}

/** Kapitel 15: offene Zuordnungen erzeugen, dann den Personenkreis wechseln wollen. */
async function umschalten({ page, shot, importOrdner }) {
  await page.getByRole('button', { name: 'Importieren', exact: true }).click();
  await beruhige(page);
  await waehle(page, 'Manuell zuordnen', 'Bildimport.txt (automatisch)');
  await leseOrdner(page, importOrdner);
  await personenkreis(page, /Lehrkräfte/);
  await page.getByRole('dialog').waitFor();
  await shot('15-umschalten');
}

/**
 * Kapitel 5, 8, 6 und 15: Zeilenmenü, Löschdialog, Stapellauf „Auto-Bearbeitung“,
 * ein entkoppeltes Foto und die Rückfrage beim Wechsel des Personenkreises.
 * Läuft zuletzt — der Stapellauf und das Entkoppeln verändern den Arbeitsstand.
 */
export async function szenenStapel(umgebung) {
  await zeileUndLoeschen(umgebung);
  await stapelUndEntkoppeln(umgebung);
  await umschalten(umgebung);
}
