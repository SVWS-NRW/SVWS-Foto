import { describe, it, expect } from 'vitest';
import { PersonRowStatusService } from './person-row-status.service';

const service = new PersonRowStatusService();

describe('PersonRowStatusService', () => {
  it('zeigt ohne Zuordnung keine Marke', () => {
    expect(service.assignmentMark(false, false)).toBeNull();
  });

  it('zeigt eine Zuordnung dieser Sitzung', () => {
    expect(service.assignmentMark(true, false)).toEqual({
      state: 'assigned',
      title: 'In dieser Sitzung ein Foto zugeordnet',
    });
  });

  it('zeigt ein zu entkoppelndes Foto als entkoppelt', () => {
    expect(service.assignmentMark(true, true)).toEqual({
      state: 'decoupled',
      title: 'Foto wird entkoppelt (beim Übertragen gelöscht)',
    });
  });

  it('zeigt ein gespeichertes Foto grün', () => {
    expect(service.fotoIcon(true, false)).toEqual({ isPositive: true, title: 'Foto in SVWS gespeichert' });
  });

  it('zeigt eine Zeile ohne Foto rot', () => {
    expect(service.fotoIcon(false, false)).toEqual({ isPositive: false, title: 'Kein Foto' });
  });

  it('zeigt ein zu entkoppelndes Foto schon vorher nicht mehr als vorhanden', () => {
    expect(service.fotoIcon(true, true)).toEqual({ isPositive: false, title: 'Foto wird entkoppelt' });
  });

  it('sammelt die IDs der Zeilen mit gespeichertem Foto', () => {
    const rows = [
      { id: 1, hasFoto: true },
      { id: 2, hasFoto: false },
      { id: 3, hasFoto: true },
    ];

    expect(service.idsWithFoto(rows)).toEqual([1, 3]);
  });

  it('hebt nur die pulsierende Zeile hervor', () => {
    expect(service.rowClass(7, 7)).toBe('student-row--pulse');
    expect(service.rowClass(8, 7)).toBeUndefined();
    expect(service.rowClass(8, null)).toBeUndefined();
  });
});
