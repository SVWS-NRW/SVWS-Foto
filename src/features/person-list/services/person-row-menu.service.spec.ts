import { describe, it, expect } from 'vitest';
import { PersonRowMenuService, type PersonRowMenuState } from './person-row-menu.service';

const service = new PersonRowMenuService();

const offen: PersonRowMenuState = {
  contextRowId: 7,
  selectedTileId: 'kachel-1',
  isAssigned: true,
  hasStoredFoto: true,
  canEditFotos: true,
};

function disabled(state: PersonRowMenuState): Record<string, boolean> {
  return Object.fromEntries(
    service
      .entries(state)
      .filter((entry) => entry.action !== 'separator')
      .map((entry) => [entry.action, 'disabled' in entry && entry.disabled])
  );
}

describe('PersonRowMenuService', () => {
  it('führt die Einträge in fester Reihenfolge mit Trenner', () => {
    expect(service.entries(offen).map((entry) => entry.action)).toEqual([
      'assign',
      'unassign',
      'separator',
      'editStored',
      'downloadStored',
      'deleteStored',
    ]);
  });

  it('gibt bei Zeile, Kachel, Zuordnung, Foto und Schreibrecht alles frei', () => {
    expect(Object.values(disabled(offen))).toEqual([false, false, false, false, false]);
  });

  it('sperrt ohne Zeile alles', () => {
    expect(Object.values(disabled({ ...offen, contextRowId: null }))).toEqual([true, true, true, true, true]);
  });

  it('sperrt "zuweisen" ohne markierte Kachel', () => {
    expect(disabled({ ...offen, selectedTileId: null }).assign).toBe(true);
  });

  it('sperrt "Zuweisung aufheben" ohne Zuordnung', () => {
    expect(disabled({ ...offen, isAssigned: false }).unassign).toBe(true);
  });

  it('sperrt Bearbeiten und Löschen ohne Schreibrecht, Speichern unter nicht', () => {
    const withoutRight = disabled({ ...offen, canEditFotos: false });

    expect(withoutRight).toMatchObject({ editStored: true, deleteStored: true, downloadStored: false });
  });

  it('sperrt alle Einträge zum gespeicherten Foto, wenn keines da ist', () => {
    const withoutPhoto = disabled({ ...offen, hasStoredFoto: false });

    expect(withoutPhoto).toMatchObject({ editStored: true, deleteStored: true, downloadStored: true });
  });
});
