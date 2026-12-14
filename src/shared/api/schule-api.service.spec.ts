import { describe, it, expect } from 'vitest';
import { SchuleApiService } from './schule-api.service';
import { fakeSvws } from '@/shared/testing/fake-svws';

const stammdaten = {
  bezeichnung1: 'Gymnasium Musterstadt',
  schulNr: 168832,
  idSchuljahresabschnitt: 42,
  abschnitte: [{ id: 42, schuljahr: 2026, abschnitt: 1, idVorigerAbschnitt: null }],
};

function service(antwort: unknown): SchuleApiService {
  return new SchuleApiService(fakeSvws({ 'GET /schule/stammdaten': antwort }).client);
}

describe('SchuleApiService', () => {
  it('bildet die Stammdaten auf Bezeichnung, aktuellen Abschnitt und Abschnitte ab', async () => {
    expect(await service(stammdaten).getSchuleInfo()).toEqual({
      bezeichnung: 'Gymnasium Musterstadt',
      schulnummer: '168832',
      idAktuellerAbschnitt: 42,
      abschnitte: [{ id: 42, schuljahr: 2026, abschnitt: 1 }],
    });
  });

  /**
   * Ein fehlender Wert bleibt `undefined` und wird **nicht** zu einem leeren
   * String verflacht: „keine Nummer ermittelbar“ ist etwas anderes als eine
   * leere Nummer.
   */
  it('lässt eine fehlende Schulnummer undefiniert', async () => {
    const info = await service({ ...stammdaten, schulNr: undefined }).getSchuleInfo();

    expect(info.schulnummer).toBeUndefined();
    expect('schulnummer' in info).toBe(false);
  });

  it('fällt ohne aktiven Abschnitt auf 0 zurück', async () => {
    expect(
      (await service({ ...stammdaten, idSchuljahresabschnitt: undefined }).getSchuleInfo())
        .idAktuellerAbschnitt
    ).toBe(0);
  });

  it('füllt eine fehlende Bezeichnung leer auf und lässt Abschnitte ohne id fallen', async () => {
    const info = await service({
      ...stammdaten,
      bezeichnung1: undefined,
      abschnitte: [{ schuljahr: 2026 }, null, { id: 43 }],
    }).getSchuleInfo();

    expect(info.bezeichnung).toBe('');
    expect(info.abschnitte).toEqual([{ id: 43, schuljahr: 0, abschnitt: 0 }]);
  });

  it('behandelt fehlende Abschnitte als leere Liste', async () => {
    expect((await service({ ...stammdaten, abschnitte: null }).getSchuleInfo()).abschnitte).toEqual([]);
  });
});
