import { describe, it, expect } from 'vitest';
import { StudentStatusDefaultService } from './student-status-default.service';
import type { SchuelerStatus } from '@/shared/types/domain.types';

describe('StudentStatusDefaultService', () => {
  const service = new StudentStatusDefaultService();

  describe('findDefaultStatusIds', () => {
    const katalog: SchuelerStatus[] = [
      { id: 1, kuerzel: 'Neuaufnahme', text: 'Neuaufnahme' },
      { id: 2, kuerzel: 'Aktiv', text: 'Aktiver Schüler' },
      { id: 3, kuerzel: 'Abgang', text: 'Abgänger' },
    ];

    it('findet den Aktiv-Status über das Kürzel', () => {
      expect(service.findDefaultStatusIds(katalog)).toEqual([2]);
    });

    it('findet ihn auch, wenn nur der Text "aktiv" enthält', () => {
      const textOnly: SchuelerStatus[] = [{ id: 9, kuerzel: 'A', text: 'derzeit aktiv' }];

      expect(service.findDefaultStatusIds(textOnly)).toEqual([9]);
    });

    it('liefert eine leere Liste, wenn es keinen Aktiv-Status gibt', () => {
      expect(service.findDefaultStatusIds([{ id: 1, kuerzel: 'Abgang', text: 'Abgänger' }])).toEqual([]);
    });
  });
});
