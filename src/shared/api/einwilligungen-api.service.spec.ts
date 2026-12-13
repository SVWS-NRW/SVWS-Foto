import { describe, it, expect } from 'vitest';
import { EinwilligungenApiService } from './einwilligungen-api.service';
import { fakeSvws } from '@/shared/testing/fake-svws';

describe('EinwilligungenApiService', () => {
  it('lädt den Katalog der Einwilligungsarten samt Personentyp', async () => {
    const svws = fakeSvws({
      'GET /schule/einwilligungsarten': [
        { id: 1, bezeichnung: 'Foto', schluessel: 'FOTO', idPersonTyp: 2 },
        { id: 2, bezeichnung: 'Ohne Angaben', schluessel: null },
      ],
    });

    expect(await new EinwilligungenApiService(svws.client).getEinwilligungsarten()).toEqual([
      { id: 1, bezeichnung: 'Foto', schluessel: 'FOTO', idPersonTyp: 2 },
      { id: 2, bezeichnung: 'Ohne Angaben', schluessel: '', idPersonTyp: null },
    ]);
  });

  it('fragt die Einwilligungen eines Schülers ab', async () => {
    const svws = fakeSvws({
      'GET /schueler/7/einwilligungen': [
        { idSchueler: 7, idEinwilligungsart: 1, status: true, abgefragt: true },
      ],
    });

    const einwilligungen = await new EinwilligungenApiService(svws.client).getEinwilligungenSchueler(7);

    expect(einwilligungen).toEqual([{ idPerson: 7, idEinwilligungsart: 1, status: true, abgefragt: true }]);
  });

  it('fragt die Einwilligungen einer Lehrkraft über ihren eigenen Endpunkt ab', async () => {
    // Eigener Endpunkt, eigene Feldnamen — nach der Abbildung sieht beides
    // gleich aus, damit die Auswertung eine bleibt.
    const svws = fakeSvws({
      'GET /lehrer/12/einwilligungen': [
        { idLehrer: 12, idEinwilligungsart: 3, istZugestimmt: false, istAbgefragt: true },
      ],
    });

    const einwilligungen = await new EinwilligungenApiService(svws.client).getEinwilligungenLehrer(12);

    expect(einwilligungen).toEqual([{ idPerson: 12, idEinwilligungsart: 3, status: false, abgefragt: true }]);
  });

  it('wertet fehlende Schalter als „nicht erteilt“ und nimmt die Kennung aus dem Aufruf', async () => {
    const svws = fakeSvws({ 'GET /schueler/7/einwilligungen': [{ idEinwilligungsart: 1 }] });

    expect(await new EinwilligungenApiService(svws.client).getEinwilligungenSchueler(7)).toEqual([
      { idPerson: 7, idEinwilligungsart: 1, status: false, abgefragt: false },
    ]);
  });

  it('lässt Einträge ohne Einwilligungsart bzw. ohne id fallen', async () => {
    const svws = fakeSvws({
      'GET /schule/einwilligungsarten': [{ id: 1 }, { bezeichnung: 'ohne id' }, null],
      'GET /schueler/7/einwilligungen': [{ status: true }, null, { idEinwilligungsart: 1, status: true }],
      'GET /lehrer/12/einwilligungen': [
        { istZugestimmt: true },
        { idEinwilligungsart: 2, istZugestimmt: true },
      ],
    });
    const service = new EinwilligungenApiService(svws.client);

    expect(await service.getEinwilligungsarten()).toEqual([
      { id: 1, bezeichnung: '', schluessel: '', idPersonTyp: null },
    ]);
    expect(await service.getEinwilligungenSchueler(7)).toHaveLength(1);
    expect(await service.getEinwilligungenLehrer(12)).toEqual([
      { idPerson: 12, idEinwilligungsart: 2, status: true, abgefragt: false },
    ]);
  });
});
