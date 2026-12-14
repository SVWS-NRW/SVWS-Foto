// Erzeugt die Fantasiedaten des Mock-SVWS: Fixtures (JSON), gezeichnete Porträts
// (SVG + JPEG) und den Beispielordner für den Fotoimport. Alles ist erfunden; die
// Bilder sind Zeichnungen, keine Fotos. Aufruf: `node dev/mock-svws/erzeuge-daten.mjs`
// (benötigt Microsoft Edge oder Chrome, um die SVGs in JPEG zu wandeln).
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rendereJpegs } from './erzeuge/rendere-jpegs.mjs';
import {
  ARTEN,
  IMPORTIERT,
  JAHRGAENGE,
  KLASSEN,
  KURSE,
  LEHRER_MIT_FOTO,
  MIT_FOTO,
  STATUS,
  benutzer,
  kompetenzen,
  kompetenzgruppen,
  lehrer,
  lehrerEinwilligungen,
  schueler,
  schuelerEinwilligungen,
  schule,
} from './erzeuge/stammdaten.mjs';
import { zeichne } from './erzeuge/zeichne-portrait.mjs';

const HIER = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(HIER, 'fixtures');
const PORTRAITS = join(HIER, 'portraits');
const IMPORT = join(HIER, 'import-beispiel');

/** Umlaute und ß für Dateinamen auflösen. */
function ascii(text) {
  return text.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}

// Zu zeichnende Personen: Schüler, Lehrkräfte und zwei Fotos ohne Zuordnung für den Import.
const personen = [
  ...schueler.map((s, i) => ({ id: s.id, index: i })),
  ...lehrer.map((l, i) => ({ id: l.id, index: i + 30 })),
  { id: 901, index: 38 },
  { id: 902, index: 39 },
];

function json(name, inhalt) {
  writeFileSync(join(FIXTURES, name), JSON.stringify(inhalt, null, 2) + '\n');
}

for (const ordner of [FIXTURES, PORTRAITS, IMPORT]) {
  rmSync(ordner, { recursive: true, force: true });
  mkdirSync(ordner, { recursive: true });
}
const svgs = Object.fromEntries(personen.map((p) => [p.id, zeichne(p.index)]));
// Bild der künstlichen Webcam (Querformat): eine Zeichnung vor hellem Hintergrund.
const webcamSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
<rect width="640" height="480" fill="#dfe7ef"/>
<rect y="380" width="640" height="100" fill="#c9d3de"/>
${zeichne(8).replace(/<svg [^>]*>/, '<svg x="140" y="0" width="360" height="480" viewBox="0 0 240 320">')}
</svg>`;
const jpegs = await rendereJpegs({
  ...Object.fromEntries(Object.entries(svgs).map(([id, svg]) => [id, { svg, breite: 480, hoehe: 640 }])),
  webcam: { svg: webcamSvg, breite: 640, hoehe: 480 },
});
// Jede Zeichnung muss einzigartig sein (die Formen wiederholen sich ab Index 60).
const hashes = Object.entries(jpegs).map(([id, daten]) => [
  id,
  createHash('sha256').update(daten).digest('hex'),
]);
const doppelt = hashes.filter(([, h], i) => hashes.findIndex(([, andere]) => andere === h) !== i);
if (doppelt.length > 0) {
  throw new Error(`Doppelte Zeichnungen: ${doppelt.map(([id]) => id).join(', ')}`);
}
// Motion-JPEG aus mehreren gleichen Bildern: Chromium spielt die Datei als Kamera ab.
writeFileSync(
  join(HIER, 'webcam-attrappe.mjpeg'),
  Buffer.concat(Array(10).fill(Buffer.from(jpegs.webcam, 'base64')))
);
for (const p of personen) {
  writeFileSync(join(PORTRAITS, `${p.id}.svg`), svgs[p.id] + '\n');
  writeFileSync(join(PORTRAITS, `${p.id}.jpg`), Buffer.from(jpegs[p.id], 'base64'));
}

const fotos = {
  schueler: Object.fromEntries([...MIT_FOTO].map((id) => [id, `${id}.jpg`])),
  lehrer: Object.fromEntries([...LEHRER_MIT_FOTO].map((id) => [id, `${id}.jpg`])),
};
json(
  'schueler.json',
  schueler.map((s) => ({ ...s, klasse: undefined }))
);
json('lehrer.json', lehrer);
json('kataloge.json', { klassen: KLASSEN, jahrgaenge: JAHRGAENGE, kurse: KURSE, status: STATUS });
json('einwilligungen.json', { arten: ARTEN, schueler: schuelerEinwilligungen, lehrer: lehrerEinwilligungen });
json('benutzer.json', { benutzer, kompetenzen, kompetenzgruppen });
json('schule.json', schule);
json('fotos.json', fotos);

// Beispielordner für „Fotos importieren“: Dateien nach Schülern benannt + Bildimport.txt.
const zeilen = ['ID;Nachname;Vorname;Geburtsdatum;Klasse;Dateiname'];
for (const id of IMPORTIERT) {
  const s = schueler.find((e) => e.id === id);
  // Dateinamen bleiben ASCII: Umlaute können je nach Dateisystem als NFC oder NFD vorliegen, und die
  // Zuordnung über Bildimport.txt vergleicht Dateinamen buchstabengenau.
  const datei = `${ascii(s.nachname)}_${ascii(s.vorname)}.jpg`;
  writeFileSync(join(IMPORT, datei), Buffer.from(jpegs[id], 'base64'));
  const [j, m, t] = s.geburtsdatum.split('-');
  zeilen.push(`${id};${s.nachname};${s.vorname};${t}.${m}.${j};${s.klasse};${datei}`);
}
writeFileSync(join(IMPORT, 'Bildimport.txt'), zeilen.join('\n') + '\n');
writeFileSync(join(IMPORT, 'Unbekannt_01.jpg'), Buffer.from(jpegs[901], 'base64'));
writeFileSync(join(IMPORT, 'Unbekannt_02.jpg'), Buffer.from(jpegs[902], 'base64'));
console.log(
  `Daten erzeugt: ${schueler.length} Schüler, ${lehrer.length} Lehrkräfte, ${personen.length} Porträts.`
);
