import { describe, it, expect } from 'vitest';
import { personBezeichnung } from './person-bezeichnung';

describe('personBezeichnung', () => {
  it('benennt den Schülerkreis', () => {
    const bezeichnung = personBezeichnung('schueler');

    expect(bezeichnung.plural).toBe('Schüler');
    expect(bezeichnung.kennung).toBe('Schüler-ID');
  });

  // „Lehrkräfte“ im Fließtext, aber „Lehrer-ID“: Die Kennung trägt den Namen
  // des SVWS-Datenvertrags, nicht die Anrede der Oberfläche.
  it('benennt den Lehrerkreis — Fließtext und Kennung unterscheiden sich', () => {
    const bezeichnung = personBezeichnung('lehrer');

    expect(bezeichnung.plural).toBe('Lehrkräfte');
    expect(bezeichnung.kennung).toBe('Lehrer-ID');
  });
});
