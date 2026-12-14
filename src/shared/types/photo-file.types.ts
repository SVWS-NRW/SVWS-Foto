/**
 * Eine eingelesene Bilddatei samt Rohdaten — die kleinste gemeinsame Einheit
 * aller Foto-Abläufe (Import, Bearbeiten, Stapel-Verkleinern).
 */
export interface PhotoFile {
  /** Dateiname inkl. Endung, z. B. `IMAGE001.JPG`. */
  readonly fileName: string;
  /** Rohdaten der Datei; Quelle für Vorschau, Bearbeitung und Skalierung. */
  readonly blob: Blob;
}
