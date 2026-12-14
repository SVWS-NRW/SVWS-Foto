/** Was ein Eintrag des Zeilen-Kontextmenüs auslöst. */
export type PersonRowMenuAction = 'assign' | 'unassign' | 'editStored' | 'downloadStored' | 'deleteStored';

/** Ein Eintrag des Zeilen-Kontextmenüs, ohne Beschriftung. */
export type PersonRowMenuEntry =
  { readonly action: PersonRowMenuAction; readonly disabled: boolean } | { readonly action: 'separator' };

/** Der Zustand, von dem das Kontextmenü einer Zeile abhängt. */
export interface PersonRowMenuState {
  /** Zeile, für die das Menü geöffnet wurde. */
  readonly contextRowId: number | null;
  /** Die markierte Kachel, die „Aktuelles Foto zuweisen“ verwenden würde. */
  readonly selectedTileId: string | null;
  /** Ist der Zeile in dieser Sitzung ein Foto zugeordnet? */
  readonly isAssigned: boolean;
  /** Hängt in SVWS bereits ein Foto an der Person? */
  readonly hasStoredFoto: boolean;
  /** Darf der Benutzer Fotos des aktiven Personenkreises ändern? */
  readonly canEditFotos: boolean;
}

/**
 * Die Regeln des Zeilen-Kontextmenüs der Personenliste: welche Einträge es gibt
 * und wann sie gesperrt sind.
 *
 * Bearbeiten und Löschen verlangen das Schreibrecht, „Speichern unter…“ nur ein
 * gespeichertes Foto — es verändert nichts.
 */
export class PersonRowMenuService {
  /**
   * Die Einträge in Anzeigereihenfolge.
   *
   * @param state - Zeile, Auswahl, Zuordnung und Rechte
   */
  entries(state: PersonRowMenuState): PersonRowMenuEntry[] {
    const withoutRow = state.contextRowId === null;
    const withoutWritablePhoto = withoutRow || !state.canEditFotos || !state.hasStoredFoto;
    return [
      { action: 'assign', disabled: state.selectedTileId === null || withoutRow },
      { action: 'unassign', disabled: withoutRow || !state.isAssigned },
      { action: 'separator' },
      { action: 'editStored', disabled: withoutWritablePhoto },
      { action: 'downloadStored', disabled: withoutRow || !state.hasStoredFoto },
      { action: 'deleteStored', disabled: withoutWritablePhoto },
    ];
  }
}
