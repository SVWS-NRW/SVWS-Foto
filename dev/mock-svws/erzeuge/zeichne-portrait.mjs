// Zeichnet die Porträts als SVG: einfache Köpfe vor farbigem Grund, keine Fotos.

// --- Porträts zeichnen -----------------------------------------------------------
const HAUT = ['#f1c9a5', '#e0ac82', '#c68c63', '#a8734b', '#f6d7bd'];
const HAAR = ['#3b2a20', '#6b4423', '#c9a24b', '#a13d2d', '#1f1f24', '#8a8a92'];
const HINTERGRUND = ['#cfe3f6', '#d8f0d4', '#fbe3c4', '#e6d6f2', '#f8d4d8', '#d2eeee'];
const SHIRT = ['#3a6ea5', '#c0504d', '#4f9a6a', '#d89b2b', '#7b5ea7', '#2f7f86'];

export function zeichne(index) {
  const haut = HAUT[index % HAUT.length];
  const haar = HAAR[(index * 3) % HAAR.length];
  const hg = HINTERGRUND[index % HINTERGRUND.length];
  const shirt = SHIRT[(index * 5) % SHIRT.length];
  const frisur = index % 4;
  const lang = frisur === 1 ? `<rect x="62" y="96" width="116" height="110" rx="40" fill="${haar}"/>` : '';
  const kappe = [
    `<path d="M70 104 Q72 52 120 50 Q168 52 170 104 Q150 78 120 80 Q90 78 70 104Z" fill="${haar}"/>`,
    `<path d="M68 112 Q64 46 120 44 Q176 46 172 112 Q166 82 120 76 Q74 82 68 112Z" fill="${haar}"/>`,
    `<path d="M74 100 Q80 56 120 54 Q160 56 166 100 Q140 66 120 70 Q100 66 74 100Z" fill="${haar}"/><circle cx="120" cy="48" r="14" fill="${haar}"/>`,
    `<path d="M72 106 Q70 60 112 52 Q168 50 168 108 Q150 74 108 84 Q86 88 72 106Z" fill="${haar}"/>`,
  ][frisur];
  const mund =
    index % 3 === 0
      ? 'M104 150 Q120 164 136 150'
      : index % 3 === 1
        ? 'M106 152 Q120 160 134 152'
        : 'M104 152 Q120 168 136 152';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320" width="240" height="320">
<rect width="240" height="320" fill="${hg}"/>
${lang}
<path d="M30 320 Q34 224 120 214 Q206 224 210 320Z" fill="${shirt}"/>
<rect x="104" y="176" width="32" height="42" rx="12" fill="${haut}"/>
<ellipse cx="120" cy="118" rx="52" ry="62" fill="${haut}"/>
${kappe}
<circle cx="100" cy="120" r="6" fill="#2b2b33"/><circle cx="140" cy="120" r="6" fill="#2b2b33"/>
<circle cx="102" cy="118" r="2" fill="#fff"/><circle cx="142" cy="118" r="2" fill="#fff"/>
<path d="${mund}" stroke="#7a3b3b" stroke-width="4" fill="none" stroke-linecap="round"/>
<circle cx="88" cy="140" r="7" fill="#e58f8f" opacity="0.35"/><circle cx="152" cy="140" r="7" fill="#e58f8f" opacity="0.35"/>
<text x="120" y="308" font-family="sans-serif" font-size="13" text-anchor="middle" fill="#ffffff" opacity="0.85">Zeichnung</text>
</svg>`;
}
