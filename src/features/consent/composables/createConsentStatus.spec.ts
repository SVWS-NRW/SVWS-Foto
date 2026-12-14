import { describe, it, expect, vi } from 'vitest';
import { createConsentStatus } from './createConsentStatus';
import type { EinwilligungenApiService } from '@/shared/api/einwilligungen-api.service';
import type { Einwilligungsart, PersonEinwilligung } from '@/shared/types/domain.types';

const ARTEN: Einwilligungsart[] = [
  { id: 3, bezeichnung: 'Foto Schüler', schluessel: '', idPersonTyp: 2 },
  { id: 4, bezeichnung: 'Foto Lehrkraft', schluessel: '', idPersonTyp: 1 },
  { id: 9, bezeichnung: 'Recht am Bild', schluessel: '', idPersonTyp: 2 },
] as Einwilligungsart[];

function einwilligung(idEinwilligungsart: number, status: boolean): PersonEinwilligung[] {
  return [{ idPerson: 7, idEinwilligungsart, status, abgefragt: true }];
}

function fakeApi(): EinwilligungenApiService & {
  getEinwilligungsarten: ReturnType<typeof vi.fn>;
  getEinwilligungenSchueler: ReturnType<typeof vi.fn>;
  getEinwilligungenLehrer: ReturnType<typeof vi.fn>;
} {
  return {
    getEinwilligungsarten: vi.fn().mockResolvedValue(ARTEN),
    getEinwilligungenSchueler: vi.fn().mockResolvedValue(einwilligung(3, true)),
    getEinwilligungenLehrer: vi.fn().mockResolvedValue(einwilligung(4, false)),
  } as unknown as ReturnType<typeof fakeApi>;
}

describe('createConsentStatus', () => {
  it('ermittelt die Foto-Einwilligungsart je Personenkreis aus einem Katalogabruf', async () => {
    const api = fakeApi();
    const consent = createConsentStatus(api);

    await Promise.all([consent.init(), consent.init()]);

    expect(api.getEinwilligungsarten).toHaveBeenCalledTimes(1);
    expect(consent.idFotoart.value).toEqual({ schueler: 3, lehrer: 4 });
    expect(consent.isReady.value).toBe(true);
  });

  it('fragt Schüler und Lehrkräfte getrennt ab und merkt sich das Ergebnis', async () => {
    const api = fakeApi();
    const consent = createConsentStatus(api);
    await consent.init();

    expect(await consent.getStatus(7)).toBe('granted');
    expect(await consent.getStatus(7, 'lehrer')).toBe('denied');
    expect(await consent.getStatus(7)).toBe('granted');

    expect(api.getEinwilligungenSchueler).toHaveBeenCalledTimes(1);
    expect(api.getEinwilligungenLehrer).toHaveBeenCalledTimes(1);
  });

  it('verwirft bei geänderter Wahl Katalog und Cache und zählt die Version hoch', async () => {
    const api = fakeApi();
    const consent = createConsentStatus(api);
    await consent.init();
    await consent.getStatus(7);

    consent.setSelection(9);

    expect(consent.version.value).toBe(1);
    expect(consent.isReady.value).toBe(false);
    expect(consent.idFotoart.value).toEqual({ schueler: null, lehrer: null });
    await consent.init();
    expect(consent.idFotoart.value.schueler).toBe(9);
    expect(await consent.getStatus(7)).toBe('unknown');
    expect(api.getEinwilligungsarten).toHaveBeenCalledTimes(2);
    expect(api.getEinwilligungenSchueler).toHaveBeenCalledTimes(2);
  });

  it('lässt bei unveränderter Wahl alles stehen', async () => {
    const consent = createConsentStatus(fakeApi());
    await consent.init();

    consent.setSelection('auto');

    expect(consent.version.value).toBe(0);
    expect(consent.isReady.value).toBe(true);
  });

  it('schaltet mit „none“ die Auswertung ab', async () => {
    const consent = createConsentStatus(fakeApi());
    consent.setSelection('none');
    await consent.init();

    expect(consent.idFotoart.value).toEqual({ schueler: null, lehrer: null });
    expect(await consent.getStatus(7)).toBe('unknown');
  });

  it('beschreibt einen Status lesbar', () => {
    expect(createConsentStatus(fakeApi()).describe('granted')).toContain('liegt vor');
  });
});
