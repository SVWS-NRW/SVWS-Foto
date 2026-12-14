import { describe, it, expect } from 'vitest';
import { BenutzerApiService } from './benutzer-api.service';
import { SvwsApiError } from './http/svws-api-error';
import { fakeSvws } from '@/shared/testing/fake-svws';

describe('BenutzerApiService', () => {
  it('lädt den angemeldeten Benutzer mit seinen Kompetenzen', async () => {
    const svws = fakeSvws({
      'GET /benutzer/angemeldet/daten': {
        id: 1,
        anzeigename: 'Admin',
        istAdmin: true,
        kompetenzen: [10],
        name: 'admin',
      },
    });

    expect(await new BenutzerApiService(svws.client).getAngemeldetenBenutzer()).toEqual({
      id: 1,
      anzeigename: 'Admin',
      istAdmin: true,
      kompetenzen: [10],
    });
  });

  it('meldet falsche Zugangsdaten als SvwsApiError mit Status 401', async () => {
    const svws = fakeSvws({ 'GET /benutzer/angemeldet/daten': new Response('', { status: 401 }) });

    const fehler = await new BenutzerApiService(svws.client)
      .getAngemeldetenBenutzer()
      .catch((e: unknown) => e);

    expect(fehler).toBeInstanceOf(SvwsApiError);
    expect(fehler).toMatchObject({ status: 401 });
  });

  it('bildet den Kompetenzkatalog auf idGruppe ab', async () => {
    const svws = fakeSvws({
      'GET /benutzer/allgemein/kompetenzen': [{ id: 10, gruppe_id: 3, bezeichnung: 'Ändern', tooltip: 'x' }],
    });

    expect(await new BenutzerApiService(svws.client).getKompetenzKatalog()).toEqual([
      { id: 10, idGruppe: 3, bezeichnung: 'Ändern' },
    ]);
  });

  it('lädt die Kompetenzgruppen', async () => {
    const svws = fakeSvws({
      'GET /benutzer/allgemein/kompetenzgruppen': [{ id: 3, bezeichnung: 'Individualdaten', spalte: 1 }],
    });

    expect(await new BenutzerApiService(svws.client).getKompetenzGruppen()).toEqual([
      { id: 3, bezeichnung: 'Individualdaten' },
    ]);
  });

  it('filtert null aus den Kompetenzen und füllt fehlende Angaben auf', async () => {
    const svws = fakeSvws({
      'GET /benutzer/angemeldet/daten': { kompetenzen: [100, null, 101] },
    });

    expect(await new BenutzerApiService(svws.client).getAngemeldetenBenutzer()).toEqual({
      id: 0,
      anzeigename: '',
      istAdmin: false,
      kompetenzen: [100, 101],
    });
  });

  it('lässt Katalogeinträge ohne id fallen und setzt Vorgaben für fehlende Felder', async () => {
    const svws = fakeSvws({
      'GET /benutzer/allgemein/kompetenzen': [{ id: 10 }, { bezeichnung: 'ohne id' }, null],
      'GET /benutzer/allgemein/kompetenzgruppen': [{ id: 3 }, { bezeichnung: 'ohne id' }],
    });
    const service = new BenutzerApiService(svws.client);

    expect(await service.getKompetenzKatalog()).toEqual([{ id: 10, idGruppe: 0, bezeichnung: '' }]);
    expect(await service.getKompetenzGruppen()).toEqual([{ id: 3, bezeichnung: '' }]);
  });
});
