import { describe, expect, it } from 'vitest';
import { isLehrerListeEintrag } from './lehrer-liste-eintrag.guard';

const entry = {
  id: 5,
  kuerzel: 'BEA',
  nachname: 'Beurlaubt',
  vorname: 'Bea',
  personTyp: 'LEHRKRAFT',
  istAktiv: true,
};

describe('isLehrerListeEintrag', () => {
  it('akzeptiert einen Eintrag, auch ohne istAktiv, kuerzel und vorname', () => {
    expect(isLehrerListeEintrag(entry)).toBe(true);
    expect(isLehrerListeEintrag({ id: 5, nachname: 'Beurlaubt' })).toBe(true);
  });

  it.each(['id', 'nachname'])('lehnt ab, wenn %s fehlt', (feld) => {
    expect(isLehrerListeEintrag({ ...entry, [feld]: undefined })).toBe(false);
  });
});
