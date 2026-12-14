import { describe, it, expect } from 'vitest';
import { EinwilligungsartOptionsService } from './einwilligungsart-options.service';
import type { Einwilligungsart } from '@/shared/types/domain.types';

const art = (id: number, bezeichnung: string): Einwilligungsart =>
  ({ id, bezeichnung, schluessel: '', idPersonTyp: null }) as Einwilligungsart;

describe('EinwilligungsartOptionsService.build', () => {
  const service = new EinwilligungsartOptionsService();

  it('bietet „automatisch“, „keine“ und alle Arten der Schule in dieser Reihenfolge an', () => {
    const optionen = service.build([art(3, 'Recht am Bild'), art(5, 'Newsletter')]);

    expect(optionen.map((option) => option.value)).toEqual(['auto', 'none', 3, 5]);
    expect(optionen.slice(1).map((option) => option.label)).toEqual([
      'Keine — Spalte ausblenden',
      'Recht am Bild',
      'Newsletter',
    ]);
  });

  it('nennt bei „automatisch“ die vermutete Foto-Art', () => {
    expect(service.build([art(3, 'Recht am Bild')])[0]?.label).toBe('Automatisch erkennen (Recht am Bild)');
  });

  it('lässt die Klammer weg, wenn keine Art nach Foto aussieht', () => {
    expect(service.build([art(5, 'Newsletter')])[0]?.label).toBe('Automatisch erkennen');
  });

  it('bietet ohne Katalog nur „automatisch“ und „keine“ an', () => {
    expect(service.build([]).map((option) => option.value)).toEqual(['auto', 'none']);
  });
});
