import { describe, it, expect } from 'vitest';
import { SchuelerApiService } from './schueler-api.service';
import { fakeSvws, type FakeSvws } from '@/shared/testing/fake-svws';

const entry = {
  id: 7,
  nachname: 'Musterfrau',
  vorname: 'Erika',
  geschlecht: 'w',
  geburtsdatum: '2010-05-01',
  idKlasse: 1,
  idJahrgang: 2,
  jahrgang: '10',
  status: 2,
  kurse: [3],
};

const auswahlliste = {
  idSchuljahresabschnitt: 9,
  schueler: [entry],
  klassen: [{ id: 1, kuerzel: '10a', beschreibung: 'Klasse 10a' }],
  kurse: [
    { id: 3, kuerzel: 'M-GK1', istSichtbar: true },
    { id: 4, kuerzel: 'verborgen', istSichtbar: false },
  ],
  jahrgaenge: [
    { id: 2, kuerzel: '10', bezeichnung: 'Jahrgang 10', istSichtbar: true },
    { id: 5, kuerzel: null, bezeichnung: null, istSichtbar: true },
    { id: 6, kuerzel: 'XX', istSichtbar: false },
  ],
};

function serviceFor(routes: Parameters<typeof fakeSvws>[0]): { service: SchuelerApiService; svws: FakeSvws } {
  const svws = fakeSvws(routes);
  return { service: new SchuelerApiService(svws.client), svws };
}

describe('SchuelerApiService', () => {
  describe('getSchuelerListe', () => {
    it('fragt den Abschnitt ab und übersetzt Schüler und Kataloge', async () => {
      const { service, svws } = serviceFor({ 'GET /schueler/abschnitt/9/auswahlliste': auswahlliste });

      const liste = await service.getSchuelerListe(9);

      expect(svws.requests.map((r) => r.key)).toEqual(['GET /schueler/abschnitt/9/auswahlliste']);
      expect(liste.schueler).toEqual([entry]);
      expect(liste.klassen).toEqual([{ id: 1, kuerzel: '10a', bezeichnung: 'Klasse 10a' }]);
    });

    it('zeigt nur sichtbare Kurse und Jahrgänge und ergänzt fehlende Kürzel', async () => {
      const { service } = serviceFor({ 'GET /schueler/abschnitt/9/auswahlliste': auswahlliste });

      const liste = await service.getSchuelerListe(9);

      expect(liste.kurse).toEqual([{ id: 3, kuerzel: 'M-GK1' }]);
      expect(liste.jahrgaenge).toEqual([
        { id: 2, kuerzel: '10', bezeichnung: 'Jahrgang 10' },
        { id: 5, kuerzel: '5', bezeichnung: '5' },
      ]);
    });

    it('nimmt das Beschreibungsfeld als Kürzel, wenn eine Klasse keines hat', async () => {
      const { service } = serviceFor({
        'GET /schueler/abschnitt/9/auswahlliste': {
          ...auswahlliste,
          klassen: [{ id: 1, kuerzel: null, beschreibung: 'Klasse 10a' }],
        },
      });

      expect((await service.getSchuelerListe(9)).klassen).toEqual([
        { id: 1, kuerzel: 'Klasse 10a', bezeichnung: 'Klasse 10a' },
      ]);
    });

    it('lässt Einträge ohne id fallen, füllt fehlende Textfelder und filtert null aus den Kursen', async () => {
      const { service } = serviceFor({
        'GET /schueler/abschnitt/9/auswahlliste': {
          ...auswahlliste,
          schueler: [{ nachname: 'Ohneid' }, null, { id: 8, kurse: [3, null] }],
          klassen: [{ kuerzel: 'ohne id' }],
        },
      });

      const liste = await service.getSchuelerListe(9);

      expect(liste.schueler).toEqual([
        {
          id: 8,
          nachname: '',
          vorname: '',
          geschlecht: '',
          geburtsdatum: null,
          idKlasse: 0,
          idJahrgang: 0,
          jahrgang: '',
          status: 0,
          kurse: [3],
        },
      ]);
      expect(liste.klassen).toEqual([]);
    });

    it('behandelt fehlende oder null-Listen als leer, lehnt aber eine Nicht-Objekt-Antwort ab', async () => {
      const empty = serviceFor({
        'GET /schueler/abschnitt/9/auswahlliste': { schueler: null, klassen: undefined },
      });
      expect(await empty.service.getSchuelerListe(9)).toEqual({
        schueler: [],
        klassen: [],
        kurse: [],
        jahrgaenge: [],
      });

      const html = serviceFor({ 'GET /schueler/abschnitt/9/auswahlliste': [] });
      await expect(html.service.getSchuelerListe(9)).rejects.toThrow(/nicht die erwartete Form/);
    });
  });

  describe('Fotos lesen', () => {
    it('liest das Foto eines Schülers, ein leeres oder fehlendes als null', async () => {
      const { service } = serviceFor({
        'GET /schueler/7/stammdaten': { id: 7, foto: 'QUJD' },
        'GET /schueler/8/stammdaten': { id: 8, foto: null },
        'GET /schueler/9/stammdaten': { id: 9, foto: '' },
      });

      expect(await service.getFoto(7)).toBe('QUJD');
      expect(await service.getFoto(8)).toBeNull();
      expect(await service.getFoto(9)).toBeNull();
    });

    it('liest die IDs mit hinterlegtem Foto aus einem gebündelten Abruf', async () => {
      const { service, svws } = serviceFor({
        'POST /schueler/stammdaten': [
          { id: 7, foto: 'QUJD' },
          { id: 8, foto: null },
        ],
      });

      expect(await service.getPersonIdsWithPhoto([7, 8])).toEqual([7]);
      expect(svws.requests[0]).toEqual({ key: 'POST /schueler/stammdaten', body: [7, 8] });
    });

    it('liefert die Fotos als Map und lässt Schüler ohne Foto weg', async () => {
      const { service } = serviceFor({
        'POST /schueler/stammdaten': [{ id: 7, foto: 'QUJD' }, { id: 8 }],
      });

      expect([...(await service.getFotos([7, 8])).entries()]).toEqual([[7, 'QUJD']]);
    });

    it('überspringt Stammdatensätze ohne id im gebündelten Abruf', async () => {
      const { service } = serviceFor({
        'POST /schueler/stammdaten': [{ foto: 'ohne id' }, null, { id: 7, foto: 'QUJD' }],
      });

      expect([...(await service.getFotos([7])).entries()]).toEqual([[7, 'QUJD']]);
    });

    it('ruft den Server bei leerer ID-Liste gar nicht erst an', async () => {
      const { service, svws } = serviceFor({});

      expect(await service.getPersonIdsWithPhoto([])).toEqual([]);
      expect((await service.getFotos([])).size).toBe(0);
      expect(svws.requests).toHaveLength(0);
    });
  });

  describe('Fotos schreiben', () => {
    it('speichert ein einzelnes Foto mit id und foto im Körper', async () => {
      const { service, svws } = serviceFor({ 'PATCH /schueler/7/stammdaten': undefined });

      await service.patchFoto({ id: 7, foto: 'QUJD' });

      expect(svws.requests).toEqual([{ key: 'PATCH /schueler/7/stammdaten', body: { id: 7, foto: 'QUJD' } }]);
    });

    it('löscht ein Foto über foto = null', async () => {
      const { service, svws } = serviceFor({ 'PATCH /schueler/7/stammdaten': undefined });

      await service.patchFoto({ id: 7, foto: null });

      expect(svws.requests[0]?.body).toEqual({ id: 7, foto: null });
    });

    it.each([
      ['204 ohne Körper', undefined],
      ['200 mit Stammdaten (laut Spezifikation)', [{ id: 7 }, { id: 8 }]],
    ])('speichert mehrere Fotos in einem Aufruf (%s)', async (_name, antwort) => {
      const { service, svws } = serviceFor({ 'PATCH /schueler/stammdaten': antwort });

      await service.patchFotosBatch([
        { id: 7, foto: 'a' },
        { id: 8, foto: 'b' },
      ]);

      expect(svws.requests).toEqual([
        {
          key: 'PATCH /schueler/stammdaten',
          body: [
            { id: 7, foto: 'a' },
            { id: 8, foto: 'b' },
          ],
        },
      ]);
    });

    it('reicht die Ablehnung des Servers als Fehler weiter', async () => {
      const { service } = serviceFor({
        'PATCH /schueler/stammdaten': new Response('Attribut foto', { status: 400 }),
      });

      await expect(service.patchFotosBatch([{ id: 7, foto: 'a' }])).rejects.toMatchObject({
        status: 400,
        detail: 'Attribut foto',
      });
    });
  });
});
