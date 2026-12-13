import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

/** Adresse, die im Bild erscheint; die Anfragen werden auf den lokalen Mock umgeleitet. */
export const SERVER_ADRESSE = 'https://svws.beispielschule.example';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization,content-type,accept',
  'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS',
};

/** Leitet Anfragen an die Fantasie-Adresse auf den lokalen Mock-Server um. */
export async function leiteServerUm(context, lokaleAdresse) {
  await context.route(`${SERVER_ADRESSE}/**`, async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    const antwort = await route.fetch({ url: request.url().replace(SERVER_ADRESSE, lokaleAdresse) });
    await route.fulfill({ response: antwort, headers: { ...antwort.headers(), ...CORS } });
  });
}

/** Legt eine Aufnahme unter `docs/assets/<name>.png` ab. */
export function aufnahme(page, zielOrdner) {
  mkdirSync(zielOrdner, { recursive: true });
  return async (name) => {
    // Kurz warten, damit Einblend-Animationen (Dialoge, Menüs) abgeschlossen sind.
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(zielOrdner, `${name}.png`) });
    console.log(`  ${name}.png`);
  };
}

/** Füllt das Anmeldeformular; `absenden` klickt zusätzlich auf „Anmelden“. */
export async function fuelleAnmeldung(page, kennwort, absenden) {
  await page.getByLabel('Serveradresse').fill(SERVER_ADRESSE);
  await page.getByLabel('Datenbankschema').fill('mockschule');
  await page.getByLabel('Benutzername').fill('admin');
  await page.getByLabel('Kennwort').fill(kennwort);
  if (absenden) {
    await page.getByRole('button', { name: 'Anmelden' }).click();
  }
}

/** Öffnet ein PrimeVue-Auswahlfeld (der Klick geht auf den sichtbaren Rahmen, nicht auf das versteckte Eingabefeld). */
export async function oeffne(page, feld) {
  await page
    .locator('.p-select, .p-multiselect')
    .filter({ has: page.getByRole('combobox', { name: feld }) })
    .click();
}

/** Wählt in einem PrimeVue-Auswahlfeld eine Option; Mehrfachauswahlen werden danach geschlossen. */
export async function waehle(page, feld, option) {
  await oeffne(page, feld);
  await page.getByRole('option', { name: option, exact: true }).click();
  await page.keyboard.press('Escape');
}

/** Wartet, bis Netzwerk und Zeichnen zur Ruhe gekommen sind. */
export async function beruhige(page) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
}

/** Lässt den Beispielordner über den Ordnerdialog der Seite einlesen. */
export async function leseOrdner(page, ordner) {
  const [dialog] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Ordner…' }).click(),
  ]);
  await dialog.setFiles(ordner);
  await beruhige(page);
}

/** Schließt den offenen Dialog über sein Schließen-Kreuz und wartet, bis er samt Abdunkelung verschwunden ist. */
export async function schliesseDialog(page) {
  await page.locator('.p-dialog-close-button').click();
  await page.locator('.p-dialog-mask').waitFor({ state: 'detached' });
}
