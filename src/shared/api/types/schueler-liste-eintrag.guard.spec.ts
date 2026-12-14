import { describe, expect, it } from 'vitest';
import { isSchuelerListeEintrag } from './schueler-liste-eintrag.guard';

describe('isSchuelerListeEintrag', () => {
  it('akzeptiert einen vollständigen Eintrag mit geburtsdatum: null', () => {
    expect(
      isSchuelerListeEintrag({
        id: 7,
        nachname: 'Beurlaubt',
        vorname: 'Bea',
        geschlecht: 'w',
        geburtsdatum: null,
        idKlasse: 1,
        idJahrgang: 2,
        jahrgang: '10',
        status: 2,
        kurse: [3],
      })
    ).toBe(true);
  });

  it('akzeptiert einen Eintrag, der nur eine id hat (Vorgaben setzt der Wrapper)', () => {
    expect(isSchuelerListeEintrag({ id: 7 })).toBe(true);
  });

  it('lehnt einen Eintrag ohne id oder mit falsch getyptem Namen ab', () => {
    expect(isSchuelerListeEintrag({ nachname: 'Beurlaubt' })).toBe(false);
    expect(isSchuelerListeEintrag({ id: 7, nachname: 5 })).toBe(false);
    expect(isSchuelerListeEintrag(null)).toBe(false);
  });
});
