import { describe, it, expect } from 'vitest';
import { LehrerApiService } from './lehrer-api.service';
import { fakeSvws, type FakeSvws } from '@/shared/testing/fake-svws';

const liste = [
  {
    id: 7,
    kuerzel: 'MUE',
    titel: 'Dr.',
    nachname: 'Beurlaubt',
    vorname: 'Anna',
    personTyp: 'LEHRKRAFT',
    istAktiv: true,
  },
  {
    id: 8,
    kuerzel: 'SCH',
    nachname: 'Seifenkiste',
    vorname: 'Bernd',
    personTyp: 'SEKRETARIAT',
    istAktiv: false,
  },
  { id: 9, kuerzel: 'OHN', nachname: 'Ohnestamm', vorname: 'Olga', personTyp: 'LEHRKRAFT' },
  { id: 10, kuerzel: 'LEE', nachname: '  ', vorname: 'Leer', personTyp: 'LEHRKRAFT' },
];

const stammdaten = [
  {
    id: 7,
    kuerzel: 'MUE',
    personalTyp: 'LEHRER',
    geschlecht: 4,
    geburtsdatum: '1980-04-01',
    istSichtbar: true,
    foto: 'QUJD',
  },
  { id: 8, personalTyp: 'SEKRETARIAT', geschlecht: 3, geburtsdatum: null, istSichtbar: false, foto: null },
];

function serviceFor(routes: Parameters<typeof fakeSvws>[0]): { service: LehrerApiService; svws: FakeSvws } {
  const svws = fakeSvws(routes);
  return { service: new LehrerApiService(svws.client), svws };
}

describe('LehrerApiService', () => {
  describe('getLehrerListe', () => {
    it('gibt Lehrkräfte und Fotostatus aus Liste plus einem gebündelten Abruf heraus', async () => {
      const { service, svws } = serviceFor({ 'GET /lehrer': liste, 'POST /lehrer/stammdaten': stammdaten });

      const result = await service.getLehrerListe();

      expect(svws.requests.map((r) => r.key)).toEqual(['GET /lehrer', 'POST /lehrer/stammdaten']);
      expect(svws.requests[1]?.body).toEqual([7, 8, 9]);
      expect(result.lehrer.slice(0, 2)).toEqual([
        {
          id: 7,
          kuerzel: 'MUE',
          nachname: 'Beurlaubt',
          vorname: 'Anna',
          istAktiv: true,
          geburtsdatum: '1980-04-01',
          geschlecht: 'w',
          personalTyp: 'LEHRER',
          istSichtbar: true,
        },
        {
          id: 8,
          kuerzel: 'SCH',
          nachname: 'Seifenkiste',
          vorname: 'Bernd',
          istAktiv: false,
          geburtsdatum: null,
          geschlecht: 'm',
          personalTyp: 'SEKRETARIAT',
          istSichtbar: false,
        },
      ]);
      expect(result.personIdsWithPhoto).toEqual([7]);
    });

    it('behält eine Lehrkraft ohne Stammdatensatz mit Vorgabewerten und verwirft Einträge ohne Nachnamen', async () => {
      const { service } = serviceFor({ 'GET /lehrer': liste, 'POST /lehrer/stammdaten': stammdaten });

      const withoutStammdaten = (await service.getLehrerListe()).lehrer.filter((l) => l.id >= 9);

      expect(withoutStammdaten).toEqual([
        {
          id: 9,
          kuerzel: 'OHN',
          nachname: 'Ohnestamm',
          vorname: 'Olga',
          istAktiv: true,
          geburtsdatum: null,
          geschlecht: 'x',
          personalTyp: '',
          istSichtbar: true,
        },
      ]);
    });

    it('fragt bei leerer Lehrerliste keine Stammdaten ab', async () => {
      const { service, svws } = serviceFor({ 'GET /lehrer': [] });

      expect(await service.getLehrerListe()).toEqual({ lehrer: [], personIdsWithPhoto: [] });
      expect(svws.requests).toHaveLength(1);
    });
  });

  describe('Fotos lesen', () => {
    it('liest das Einzelfoto', async () => {
      const { service } = serviceFor({ 'GET /lehrer/7/stammdaten': { id: 7, foto: 'QUJD' } });

      expect(await service.getFoto(7)).toBe('QUJD');
    });

    it('gibt die gebündelten Fotos als Map heraus und die Kennungen mit Foto', async () => {
      const { service } = serviceFor({ 'POST /lehrer/stammdaten': stammdaten });

      expect([...(await service.getFotos([7, 8])).entries()]).toEqual([[7, 'QUJD']]);
      expect(await service.getPersonIdsWithPhoto([7, 8])).toEqual([7]);
    });
  });

  describe('Fotos schreiben', () => {
    it('schreibt ein einzelnes Foto: nur foto im Körper, Antwort 200 ohne Inhalt ist Erfolg', async () => {
      const { service, svws } = serviceFor({
        'PATCH /lehrer/7/stammdaten': new Response('', { status: 200 }),
      });

      await service.patchFoto({ id: 7, foto: 'QUJD' });

      expect(svws.requests).toEqual([{ key: 'PATCH /lehrer/7/stammdaten', body: { foto: 'QUJD' } }]);
    });

    it('schreibt mehrere Fotos nacheinander — die Schnittstelle kennt keinen Sammel-PATCH', async () => {
      const { service, svws } = serviceFor({
        'PATCH /lehrer/7/stammdaten': undefined,
        'PATCH /lehrer/8/stammdaten': undefined,
      });

      await service.patchFotosBatch([
        { id: 7, foto: 'A' },
        { id: 8, foto: null },
      ]);

      expect(svws.requests).toEqual([
        { key: 'PATCH /lehrer/7/stammdaten', body: { foto: 'A' } },
        { key: 'PATCH /lehrer/8/stammdaten', body: { foto: null } },
      ]);
    });

    it('bricht beim ersten Fehlschlag ab, statt weiterzuschreiben', async () => {
      // Teilerfolge sind hier möglich — was geschrieben ist, bleibt geschrieben.
      // Weiterzumachen würde die Zahl der bereits geschriebenen Bilder
      // unbestimmbar machen.
      const { service, svws } = serviceFor({
        'PATCH /lehrer/7/stammdaten': undefined,
        'PATCH /lehrer/8/stammdaten': new Response('', { status: 403 }),
        'PATCH /lehrer/9/stammdaten': undefined,
      });

      await expect(
        service.patchFotosBatch([
          { id: 7, foto: 'A' },
          { id: 8, foto: 'B' },
          { id: 9, foto: 'C' },
        ])
      ).rejects.toMatchObject({ status: 403 });
      expect(svws.requests).toHaveLength(2);
    });
  });

  it('schreibt einzeln — die Blockgröße ist deshalb 1', () => {
    expect(new LehrerApiService(fakeSvws({}).client).chunkSize).toBe(1);
  });

  it('lässt Listen- und Stammdateneinträge ohne id fallen, auch null', async () => {
    const { service } = serviceFor({
      'GET /lehrer': [{ nachname: 'Ohneid' }, null, { id: 7, nachname: 'Beurlaubt' }],
      'POST /lehrer/stammdaten': [{ foto: 'ohne id' }, null, { id: 7, foto: 'QUJD' }],
    });

    const result = await service.getLehrerListe();

    expect(result.lehrer.map((l) => l.id)).toEqual([7]);
    expect(result.personIdsWithPhoto).toEqual([7]);
  });

  it('lehnt eine Antwort ab, die keine Liste ist', async () => {
    const { service } = serviceFor({ 'GET /lehrer': { fehler: true } });

    await expect(service.getLehrerListe()).rejects.toThrow(/nicht die erwartete Form/);
  });
});
