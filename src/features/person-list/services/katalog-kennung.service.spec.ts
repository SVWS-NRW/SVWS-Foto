import { describe, it, expect } from 'vitest';
import { KatalogKennungService } from './katalog-kennung.service';

describe('KatalogKennungService', () => {
  const service = new KatalogKennungService();

  it('behält je Kennung den ersten Eintrag in Eingabereihenfolge', () => {
    const entries = [
      { id: 20, kuerzel: '10a' },
      { id: 11, kuerzel: '11b' },
      { id: 10, kuerzel: '10a' },
    ];

    expect(service.uniqueByKennung(entries).map((e) => e.id)).toEqual([20, 11]);
  });

  it('liefert ohne Auswahl keine ID-Menge', () => {
    expect(service.gleichbenannteIds([{ id: 10, kuerzel: '10a' }], null)).toBeNull();
  });

  it('liefert alle IDs gleicher Kennung, Schreibweise egal', () => {
    const entries = [
      { id: 10, kuerzel: '10a' },
      { id: 20, kuerzel: ' 10A ' },
      { id: 11, kuerzel: '11b' },
    ];

    expect([...(service.gleichbenannteIds(entries, 20) ?? [])]).toEqual([10, 20]);
  });

  it('liefert für eine unbekannte ID nur diese selbst', () => {
    expect([...(service.gleichbenannteIds([], 7) ?? [])]).toEqual([7]);
  });

  it('verknüpft Einträge ohne Kennung nicht miteinander', () => {
    const ohne = [
      { id: 10, kuerzel: '' },
      { id: 20, kuerzel: '' },
    ];

    expect([...(service.gleichbenannteIds(ohne, 10) ?? [])]).toEqual([10]);
  });
});
