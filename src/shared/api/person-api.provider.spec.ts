import { describe, it, expect, afterEach, vi } from 'vitest';
import { personApi } from './person-api.provider';
import { BATCH_CHUNK_SIZE, SchuelerApiService } from './schueler-api.service';
import { LehrerApiService } from './lehrer-api.service';
import type { PersonFotoApi } from './person-foto-api';

afterEach(() => {
  personApi.setSelector(null);
});

describe('personApi', () => {
  it('liefert ohne gesetzte Auswahl die Schülerdaten', () => {
    // Erlaubende Vorgabe wie beim Schreibwächter: Tests und Werkzeuge, die den
    // Wrapper einzeln benutzen, sollen ohne Anwendungsschicht arbeiten können.
    expect(personApi.aktuell()).toBeInstanceOf(SchuelerApiService);
  });

  it('folgt der gesetzten Auswahl', () => {
    const lehrer = new LehrerApiService();
    personApi.setSelector(() => lehrer);

    expect(personApi.aktuell()).toBe(lehrer);
  });

  it('fragt die Auswahl bei jedem Zugriff neu — der Modus wechselt zur Laufzeit', () => {
    const results: PersonFotoApi[] = [new SchuelerApiService(), new LehrerApiService()];
    let aufruf = 0;
    personApi.setSelector(() => results[aufruf++] as PersonFotoApi);

    expect(personApi.aktuell()).toBe(results[0]);
    expect(personApi.aktuell()).toBe(results[1]);
  });

  it('kehrt mit null zur Vorgabe zurück', () => {
    personApi.setSelector(() => new LehrerApiService());
    personApi.setSelector(null);

    expect(personApi.aktuell()).toBeInstanceOf(SchuelerApiService);
  });
});

describe('personApi als durchreichender Zugriff', () => {
  it('leitet jeden Aufruf an den GERADE gewählten Dienst weiter', async () => {
    // Der Kern: Verbraucher halten `personApi` fest und erzeugen sich den Dienst
    // nicht selbst. Sonst arbeitete eine beim Start gebaute Composable nach dem
    // Umschalten weiter auf dem alten Personenkreis - und schriebe Lehrerfotos
    // in Schülerstammdaten.
    const schueler = { getFoto: vi.fn().mockResolvedValue('S') } as unknown as PersonFotoApi;
    const lehrer = { getFoto: vi.fn().mockResolvedValue('L') } as unknown as PersonFotoApi;
    let aktiv = schueler;
    personApi.setSelector(() => aktiv);

    expect(await personApi.getFoto(1)).toBe('S');
    aktiv = lehrer;
    expect(await personApi.getFoto(1)).toBe('L');
  });

  it('nennt die Blockgröße des aktuellen Dienstes', () => {
    personApi.setSelector(() => new LehrerApiService());
    expect(personApi.chunkSize).toBe(1);

    personApi.setSelector(() => new SchuelerApiService());
    expect(personApi.chunkSize).toBe(BATCH_CHUNK_SIZE);
  });

  it('reicht die übrigen Fotowege durch', async () => {
    const dienst = {
      getFotos: vi.fn().mockResolvedValue(new Map([[1, 'A']])),
      getPersonIdsWithPhoto: vi.fn().mockResolvedValue([1]),
      patchFoto: vi.fn().mockResolvedValue(undefined),
      patchFotosBatch: vi.fn().mockResolvedValue(undefined),
    } as unknown as PersonFotoApi;
    personApi.setSelector(() => dienst);

    await personApi.getFotos([1]);
    await personApi.getPersonIdsWithPhoto([1]);
    await personApi.patchFoto({ id: 1, foto: null });
    await personApi.patchFotosBatch([{ id: 1, foto: 'A' }]);

    expect(dienst.getFotos).toHaveBeenCalledWith([1]);
    expect(dienst.getPersonIdsWithPhoto).toHaveBeenCalledWith([1]);
    expect(dienst.patchFoto).toHaveBeenCalledWith({ id: 1, foto: null });
    expect(dienst.patchFotosBatch).toHaveBeenCalledWith([{ id: 1, foto: 'A' }]);
  });
});
