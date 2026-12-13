import type { FramingStyle } from '@/features/auto-crop/types/auto-crop.types';
import type { SchuelerListeEintrag } from '@/shared/types/domain.types';
import type { PhotoFile } from '@/shared/types/photo-file.types';

/** Die fünf Aufnahme-/Zuordnungsarten. */
export type PhotoImportMode =
  /** Fotos aus Dateien laden und manuell zuordnen. */
  | 'manual'
  /** Fotos aus `Bildimport.txt` laden und automatisch zuordnen. */
  | 'bildimportTxt'
  /** Dateiname = interne Schüler-ID. */
  | 'filenameId'
  /** `meta.xml` einer Fotografen-CD (Nachname + Vorname + Geburtsdatum). */
  | 'metaXml'
  /** Direktaufnahme per Webcam (Einzelspeicherung statt Sammel-Speichern). */
  | 'webcam';

/**
 * Übergeordneter Arbeitsmodus des Foto-Bereichs (rechte Seite):
 * - `import`: Fotos aus Ordner/Webcam einlesen und Schülern zuordnen (bisheriges Verhalten).
 * - `edit`: die bereits in SVWS gespeicherten Fotos der (gefilterten) Schülerliste
 *   laden und nachbearbeiten (zuschneiden/drehen), dann zurückschreiben.
 */
export type PhotoWorkflowMode = 'import' | 'edit';

/** Zusatztasten beim Kachel-Klick — steuern Einzel-/Bereichs-/Umschalt-Auswahl. */
export interface SelectModifiers {
  /** Shift: zusammenhängender Bereich vom Anker bis zur Kachel. */
  readonly shift: boolean;
  /** Strg/Cmd: einzelne Kachel in der Auswahl an/aus. */
  readonly toggle: boolean;
}

/** Ein Eintrag der `Bildimport.txt` (Anhang B des Handbuchs). */
export interface BildimportEintrag {
  readonly id: number;
  readonly nachname: string;
  readonly vorname: string;
  /** ISO-Datum oder `null`, wenn die Datei kein deutbares Datum enthält. */
  readonly geburtsdatum: string | null;
  readonly klasse: string;
  readonly dateiname: string;
}

/** Ein Personendatensatz aus der `meta.xml` einer Fotografen-CD. */
export interface MetaXmlEintrag {
  readonly nachname: string;
  readonly vorname: string;
  readonly geburtsdatum: string | null;
  readonly dateiname: string;
}

/**
 * Was ein Stapellauf tun soll. Beide Schritte lassen sich einzeln oder
 * gemeinsam wählen; gemeinsam laufen sie in **einem** Durchgang je Foto.
 */
export interface PhotoBatchOptions {
  /** Querformate ins Hochformat drehen — die Richtung bestimmt das Gesicht. */
  readonly upright: boolean;
  /** Ausschnitt automatisch um das erkannte Gesicht legen. */
  readonly crop: boolean;
  /** Rahmen-Stil des Auto-Zuschnitts (nur bei `crop`). */
  readonly style: FramingStyle;
  /** Einschränkung auf bestimmte Kacheln (Mehrfachauswahl); ohne Angabe alle. */
  readonly tileIds?: readonly string[] | undefined;
}

/** Ergebnis eines Stapellaufs über die geladenen Fotos. */
export interface PhotoBatchResult {
  /** Anzahl Fotos, die vom Quer- ins Hochformat gedreht wurden. */
  readonly uprighted: number;
  /**
   * Anzahl Querformate, deren Richtung sich **nicht** bestimmen ließ.
   *
   * Sie bleiben liegen, wie sie sind: Ein falsch herum gedrehtes Foto ist
   * schlimmer als ein quer liegendes, das noch auffällt.
   */
  readonly uprightUnknown: number;
  /** Anzahl Fotos, für die ein Ausschnitt gesetzt wurde. */
  readonly cropped: number;
  /** Anzahl Fotos ohne erkennbares Gesicht (Ausschnitt unverändert gelassen). */
  readonly withoutFace: number;
  /** Fotos, bei denen der Lauf fehlschlug (Dateiname -> Grund). */
  readonly errors: ReadonlyMap<string, string>;
}

/** Ergebnis eines Sammel-Speicherlaufs ("In Datenbank übertragen"). */
export interface BatchSaveResult {
  readonly saved: number;
  /** Kacheln, die nicht gespeichert werden konnten (Dateiname -> Grund). */
  readonly errors: ReadonlyMap<string, string>;
}

/**
 * Minimal benötigte Personendaten zum Aufbau einer Bearbeiten-Kachel. Bewusst nur
 * `id/nachname/vorname`, damit sowohl `SchuelerListeEintrag` als auch die
 * gefilterte `PersonRowViewModel` übergeben werden können.
 */
export type PersonPhotoRef = Pick<SchuelerListeEintrag, 'id' | 'nachname' | 'vorname'>;

/** Ein Foto samt der Person, zu der es gehört (Bearbeiten-Modus). */
export interface PersonPhotoItem {
  readonly file: PhotoFile;
  readonly student: PersonPhotoRef;
}
