import { describe, it, expect } from 'vitest';
import { SchuelerStatusApiService } from './schueler-status-api.service';
import { fakeSvws } from '@/shared/testing/fake-svws';

describe('SchuelerStatusApiService', () => {
  it('lädt den Statuskatalog und übernimmt nur die genutzten Felder', async () => {
    const svws = fakeSvws({
      'GET /schule/schueler/status': [
        { id: 2, kuerzel: 'A', text: 'Aktiv', schluessel: '2', gueltigVon: null },
      ],
    });

    expect(await new SchuelerStatusApiService(svws.client).getStatusKatalog()).toEqual([
      { id: 2, kuerzel: 'A', text: 'Aktiv' },
    ]);
  });

  it('füllt fehlende Texte leer auf und lässt Einträge ohne id fallen', async () => {
    const svws = fakeSvws({
      'GET /schule/schueler/status': [{ id: 2, kuerzel: 'A' }, { text: 'ohne id' }, null],
    });

    expect(await new SchuelerStatusApiService(svws.client).getStatusKatalog()).toEqual([
      { id: 2, kuerzel: 'A', text: '' },
    ]);
  });

  it('lehnt eine Antwort ab, die keine Liste ist', async () => {
    const svws = fakeSvws({ 'GET /schule/schueler/status': {} });

    await expect(new SchuelerStatusApiService(svws.client).getStatusKatalog()).rejects.toThrow(
      /nicht die erwartete Form/
    );
  });
});
