/** Darstellung der Zuordnungsspalte einer Zeile. */
export interface AssignmentMarkView {
  readonly state: 'assigned' | 'decoupled';
  readonly title: string;
}

/** Darstellung der Fotospalte einer Zeile. */
export interface FotoIconView {
  readonly isPositive: boolean;
  readonly title: string;
}

/** CSS-Klasse der Zeile, deren Verknüpfung gerade bestätigt wird. */
const PULSE_ROW_CLASS = 'student-row--pulse';

/**
 * Was die Spalten „Zuord.“ und „Foto“ sowie die Zeilenhervorhebung der
 * Personenliste anzeigen.
 *
 * Ein entkoppeltes Foto wird beim Übertragen gelöscht; die Fotospalte zeigt es
 * deshalb schon vorher nicht mehr als vorhanden.
 */
export class PersonRowStatusService {
  /**
   * Die Zuordnungsmarke — `null`, wenn der Zeile kein Foto zugeordnet ist.
   *
   * @param isAssigned - ist in dieser Sitzung ein Foto zugeordnet?
   * @param isDecoupled - wird das gespeicherte Foto entkoppelt?
   */
  assignmentMark(isAssigned: boolean, isDecoupled: boolean): AssignmentMarkView | null {
    if (!isAssigned) {
      return null;
    }
    return isDecoupled
      ? { state: 'decoupled', title: 'Foto wird entkoppelt (beim Übertragen gelöscht)' }
      : { state: 'assigned', title: 'In dieser Sitzung ein Foto zugeordnet' };
  }

  /**
   * Die Ampel der Fotospalte.
   *
   * @param hasFoto - hängt in SVWS ein Foto an der Person?
   * @param isDecoupled - wird es beim Übertragen gelöscht?
   */
  fotoIcon(hasFoto: boolean, isDecoupled: boolean): FotoIconView {
    if (isDecoupled) {
      return { isPositive: false, title: 'Foto wird entkoppelt' };
    }
    return hasFoto
      ? { isPositive: true, title: 'Foto in SVWS gespeichert' }
      : { isPositive: false, title: 'Kein Foto' };
  }

  /**
   * Die IDs der Zeilen, an denen ein gespeichertes Foto hängt — Umfang von
   * „Fotos der Filterung löschen…“.
   *
   * @param rows - die sichtbaren Zeilen
   */
  idsWithFoto(rows: readonly { readonly id: number; readonly hasFoto: boolean }[]): number[] {
    return rows.filter((row) => row.hasFoto).map((row) => row.id);
  }

  /**
   * Hebt die Zeile hervor, deren Verknüpfung gerade bestätigt wird.
   *
   * Die Bestätigung liegt auf der **Zeile** und nicht auf dem Zuordnungssymbol:
   * Ein 16 px kleines Zeichen, das kurz die Farbe wechselt, übersieht man in
   * einer dichten Tabelle — ein Rahmen um die ganze Zeile nicht.
   *
   * @param idPerson - ID der Zeile
   * @param pulsePersonId - Person, deren Verknüpfung gerade pulsiert
   */
  rowClass(idPerson: number, pulsePersonId: number | null): string | undefined {
    return idPerson === pulsePersonId ? PULSE_ROW_CLASS : undefined;
  }
}
