// Wandelt SVG-Zeichnungen mit dem Systembrowser (Edge oder Chrome) in JPEG.
import { chromium } from 'playwright-core';

async function launche() {
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      /* nächster Browser */
    }
  }
  throw new Error('Weder Microsoft Edge noch Google Chrome gefunden.');
}

export async function rendereJpegs(svgs) {
  const browser = await launche();
  try {
    const page = await browser.newPage();
    return await page.evaluate(async (liste) => {
      const out = {};
      for (const [id, { svg, breite, hoehe }] of Object.entries(liste)) {
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = breite;
        canvas.height = hoehe;
        canvas.getContext('2d').drawImage(img, 0, 0, breite, hoehe);
        out[id] = canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
      }
      return out;
    }, svgs);
  } finally {
    await browser.close();
  }
}
