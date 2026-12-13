/** Ampelstatus einer Foto-Kachel. */
export type PhotoTileStatus = 'unassigned' | 'assigned';

/** Anzeige-Objekt einer Kachel in der Kachelansicht — enthält keine Rohdaten der API. */
export interface PhotoTileViewModel {
  /** Stabile Kachel-ID (Dateiname), Schlüssel für Drag & Drop. */
  readonly id: string;
  readonly fileName: string;
  /** Dateiname ohne Endung — im Modus `filenameId` zugleich die Schüler-ID. */
  readonly fileNameWithoutExtension: string;
  /** Object-URL der Vorschau. */
  readonly previewUrl: string;
  /** Dateiname (unzugeordnet) bzw. `Nachname, Vorname` (zugeordnet). */
  readonly displayName: string;
  readonly status: PhotoTileStatus;
  /** Zugeordneter Schüler oder `null`. */
  readonly assignedPersonId: number | null;
  /** `true`, wenn das Foto im Editor bearbeitet wurde (nicht-destruktiv). */
  readonly isEdited: boolean;
  /**
   * Nur im Bearbeiten-Modus: `true`, wenn das gespeicherte Foto **entkoppelt**
   * (gelöscht) werden soll. Beim Übertragen wird dann `foto = null` gesendet;
   * der SVWS-Server zeigt danach die Silhouette.
   */
  readonly markedForDeletion?: boolean;
}
