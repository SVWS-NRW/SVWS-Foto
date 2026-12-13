import { describe, expect, it } from 'vitest';
import { isLehrerStammdaten } from './lehrer-stammdaten.guard';

const stammdaten = {
  id: 5,
  kuerzel: 'MUE',
  personalTyp: 'LEHRKRAFT',
  geschlecht: 4,
  geburtsdatum: '1980-04-01',
  istSichtbar: true,
  foto: null,
};

describe('isLehrerStammdaten', () => {
  it('akzeptiert Stammdaten mit foto: null und geburtsdatum: null', () => {
    expect(isLehrerStammdaten(stammdaten)).toBe(true);
    expect(isLehrerStammdaten({ ...stammdaten, geburtsdatum: null })).toBe(true);
  });

  it('akzeptiert einen Datensatz ohne die optionalen Felder', () => {
    expect(isLehrerStammdaten({ id: 5 })).toBe(true);
  });

  it('lehnt ein fehlendes id und ein Geschlecht als Text ab', () => {
    expect(isLehrerStammdaten({ ...stammdaten, id: undefined })).toBe(false);
    expect(isLehrerStammdaten({ ...stammdaten, geschlecht: 'w' })).toBe(false);
  });
});
