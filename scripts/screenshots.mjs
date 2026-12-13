// Erzeugt die Bilder des Handbuchs: startet `vite --mode mock` (Mock-SVWS mit
// Fantasiedaten), steuert Microsoft Edge bzw. Chrome per Playwright und legt die
// Aufnahmen als `docs/assets/<NN>-<slug>.png` ab (1280 x 800, helles Design).
// Aufruf: `npm run docs:screenshots`. Es wird kein Browser heruntergeladen.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { aufnahme, leiteServerUm } from './screenshots/hilfen.mjs';
import { szenenAnmeldung } from './screenshots/szenen-anmeldung.mjs';
import { szenenListe } from './screenshots/szenen-liste.mjs';
import { szenenImport } from './screenshots/szenen-import.mjs';
import { szenenSpeichern } from './screenshots/szenen-speichern.mjs';
import { szenenDialoge } from './screenshots/szenen-dialoge.mjs';
import { szenenStapel } from './screenshots/szenen-stapel.mjs';

const PROJEKT = fileURLToPath(new URL('..', import.meta.url));
const ASSETS = fileURLToPath(new URL('../docs/assets', import.meta.url));
const IMPORT_ORDNER = fileURLToPath(new URL('../dev/mock-svws/import-beispiel', import.meta.url));
const WEBCAM_BILD = fileURLToPath(new URL('../dev/mock-svws/webcam-attrappe.mjpeg', import.meta.url));
const PORT = 1431;

/** Startet Edge (sonst Chrome) mit einer künstlichen Kamera (gezeichnetes Bild) für die Webcam-Szene. */
async function startBrowser() {
  const args = [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    `--use-file-for-fake-video-capture=${WEBCAM_BILD}`,
  ];
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await chromium.launch({ channel, args });
    } catch {
      /* nächster Browser */
    }
  }
  throw new Error('Weder Microsoft Edge noch Google Chrome gefunden.');
}

/** Sichert zu, dass der Produktions-Build nichts vom Mock enthält (eigener Prozess, wirft sonst). */
function pruefeBuild() {
  console.log('Prüfe: Produktions-Build enthält kein mock-svws …');
  const skript = fileURLToPath(new URL('../dev/mock-svws/pruefe-produktions-build.mjs', import.meta.url));
  execFileSync(process.execPath, [skript, PROJEKT], { stdio: 'inherit' });
  console.log('  sauber.');
}

/** Öffnet eine Seite mit festem Fenster, hellem Design und umgeleiteter Serveradresse. */
async function oeffneSeite(browser) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    locale: 'de-DE',
    colorScheme: 'light',
    permissions: ['camera'],
  });
  await context.addInitScript(() => {
    localStorage.setItem('dark-mode', 'light');
    // Ohne Ordnerdialog des Systems: die App fällt auf das Eingabefeld zurück, das Playwright bedient.
    delete window.showDirectoryPicker;
  });
  await leiteServerUm(context, `http://localhost:${PORT}`);
  const page = await context.newPage();
  await page.goto(`http://localhost:${PORT}/`);
  return page;
}

/** Spielt alle Szenen ab; bei einem Fehler bleibt ein Bild des Zustands in `screenshots-tmp/`. */
async function nimmAuf(page) {
  const umgebung = { page, shot: aufnahme(page, ASSETS), importOrdner: IMPORT_ORDNER };
  console.log('Nehme auf nach docs/assets/ …');
  try {
    for (const szenen of [
      szenenAnmeldung,
      szenenListe,
      szenenImport,
      szenenSpeichern,
      szenenDialoge,
      szenenStapel,
    ]) {
      await szenen(umgebung);
    }
  } catch (fehler) {
    try {
      await page.screenshot({
        path: fileURLToPath(new URL('../screenshots-tmp/fehler.png', import.meta.url)),
      });
    } catch {
      /* das Bild ist nur eine Hilfe; der ursprüngliche Fehler zählt */
    }
    throw fehler;
  }
}

async function main() {
  pruefeBuild();
  const server = await createServer({
    root: PROJEKT,
    mode: 'mock',
    logLevel: 'warn',
    server: { port: PORT, strictPort: true },
  });
  let browser;
  try {
    await server.listen();
    browser = await startBrowser();
    await nimmAuf(await oeffneSeite(browser));
  } finally {
    // Beide Aufräumschritte laufen immer; ein Fehler darin ersetzt nie den ursprünglichen.
    await Promise.allSettled([browser?.close(), server.close()]);
  }
}

main().catch((fehler) => {
  console.error(fehler);
  process.exitCode = 1;
});
