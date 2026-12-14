import { describe, it, expect, vi, beforeEach } from 'vitest';
import { usePersonPhotoDownload } from './usePersonPhotoDownload';
import type { SchuelerApiService } from '@/shared/api/schueler-api.service';
import { SvwsApiError } from '@/shared/api/http/svws-api-error';

const saveFileAs = vi.fn();
vi.mock('@/shared/utils/save-file-as', () => ({
  saveFileAs: (...args: unknown[]) => saveFileAs(...args),
}));

const schueler = { id: 7, nachname: 'Mohnblume', vorname: 'Anna' };

/** Schüler-API mit vorgegebenem Foto (oder Fehler). */
function api(getFoto: () => Promise<string | null>): SchuelerApiService {
  return { getFoto } as unknown as SchuelerApiService;
}

describe('usePersonPhotoDownload', () => {
  beforeEach(() => {
    saveFileAs.mockReset();
    saveFileAs.mockResolvedValue(true);
  });

  it('schlägt Nachname_Vorname.jpg als Dateinamen vor', async () => {
    const download = usePersonPhotoDownload(api(() => Promise.resolve(btoa('bild'))));

    await expect(download.download(schueler)).resolves.toBe(true);
    expect(saveFileAs).toHaveBeenCalledWith(expect.any(Uint8Array), 'Mohnblume_Anna.jpg');
  });

  it('reicht die Bilddaten unverändert durch', async () => {
    const download = usePersonPhotoDownload(api(() => Promise.resolve(btoa('AB'))));

    await download.download(schueler);

    const bytes = saveFileAs.mock.calls[0]?.[0] as Uint8Array;
    expect([...bytes]).toEqual(['A'.charCodeAt(0), 'B'.charCodeAt(0)]);
  });

  it('entfernt Zeichen, die in Dateinamen nicht vorkommen duerfen', async () => {
    const download = usePersonPhotoDownload(api(() => Promise.resolve(btoa('bild'))));

    await download.download({ id: 8, nachname: 'von der Ähre/Bach', vorname: 'Max' });

    expect(saveFileAs).toHaveBeenCalledWith(expect.any(Uint8Array), 'von_der_ÄhreBach_Max.jpg');
  });

  it('fällt auf die ID zurück, wenn kein Name übrig bleibt', async () => {
    const download = usePersonPhotoDownload(api(() => Promise.resolve(btoa('bild'))));

    await download.download({ id: 9, nachname: '', vorname: '' });

    expect(saveFileAs).toHaveBeenCalledWith(expect.any(Uint8Array), 'schueler-9.jpg');
  });

  it('meldet, wenn gar kein Foto gespeichert ist', async () => {
    const download = usePersonPhotoDownload(api(() => Promise.resolve(null)));

    await expect(download.download(schueler)).resolves.toBe(false);
    expect(download.errorMessage.value).toContain('kein Foto');
    expect(saveFileAs).not.toHaveBeenCalled();
  });

  it('übersetzt einen Serverfehler in eine Meldung', async () => {
    const download = usePersonPhotoDownload(
      api(() => Promise.reject(new SvwsApiError('GET /x', null, 'Server nicht erreichbar')))
    );

    await expect(download.download(schueler)).resolves.toBe(false);
    expect(download.errorMessage.value).toBeTruthy();
    expect(download.isBusy.value).toBe(false);
  });

  it('meldet einen Abbruch des Dialogs nicht als Fehler', async () => {
    saveFileAs.mockResolvedValue(false);
    const download = usePersonPhotoDownload(api(() => Promise.resolve(btoa('bild'))));

    await expect(download.download(schueler)).resolves.toBe(false);
    expect(download.errorMessage.value).toBeNull();
  });
});
