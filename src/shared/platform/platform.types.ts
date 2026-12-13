/** Ein vom Anwender gewählter Fotoordner (nur oberste Ebene, alle Dateien ungefiltert). */
export interface PickedFolder {
  readonly name: string;
  readonly files: readonly File[];
}

/** Schreibziel für mehrere Dateien: echter Ordner oder ZIP-Archiv. */
export interface FolderWriter {
  /** Anzeigename des Ziels (Ordnername bzw. Archivname). */
  readonly name: string;
  /** Namen der Dateien, die im Ziel (oberste Ebene) schon liegen; beim ZIP leer. */
  existingNames(): Promise<readonly string[]>;
  /** Legt eine Datei unter einem relativen Pfad (`a/b.jpg`) ab. */
  writeFile(relativePath: string, data: Blob): Promise<void>;
  /** Schließt einen Lauf ab (beim ZIP-Fallback startet hier der Download); das Ziel bleibt für weitere Läufe nutzbar. */
  finish(): Promise<void>;
}

/** Dateizugriff der Plattform (Browser oder Electron). */
export interface PlatformFiles {
  /** Lässt einen Fotoordner wählen; `null` = abgebrochen. */
  pickPhotoFolder(): Promise<PickedFolder | null>;
  /** Öffnet ein Schreibziel; `null` = abgebrochen. */
  openFolderWriter(suggestedName: string): Promise<FolderWriter | null>;
  /** Speichert eine einzelne Datei; `false` = abgebrochen. */
  saveFile(suggestedName: string, data: Blob): Promise<boolean>;
}

/** Einfache Ablage für Einstellungen (nicht für Geheimnisse). */
export interface SettingsStorage {
  load(key: string): unknown;
  save(key: string, value: unknown): void;
  remove(key: string): void;
}

/** Ablage für Geheimnisse (z. B. Kennwort); im Browser nie verfügbar. */
export interface SecretStorage {
  isAvailable(): Promise<boolean>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}
