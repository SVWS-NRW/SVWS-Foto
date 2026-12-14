import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/** Woher der Puls ausgelöst wurde — bestimmt, welcher Bereich scrollt. */
export type PulseOrigin = 'tile' | 'row';

/** Geteilter Zustand der manuellen Foto-Zuordnung (Kachelansicht ↔ Personenliste). */
export interface PhotoStagingState {
  tiles: PhotoTileViewModel[];
  /** Aktuell markierte Kacheln (Einzel- oder Mehrfachauswahl). */
  selectedTileIds: string[];
  /** Anker der Bereichsauswahl (letzter Einzelklick), für Shift-Klick. */
  selectionAnchorId: string | null;
  /** Aktuell markierter Schüler (für „Zuordnen“/Kontextmenü/Vorschau). */
  selectedPersonId: number | null;
  /** Schüler, dessen Verknüpfung (Foto ↔ Zeile) gerade gelb pulsiert. */
  pulsePersonId: number | null;
  /** Auslöser des Pulses: geklickt wurde eine Kachel bzw. eine Zeile. */
  pulseOrigin: PulseOrigin | null;
  /**
   * Schüler, zu dem die **Gegenseite** scrollen soll, und von wo aus geklickt
   * wurde.
   *
   * Bewusst getrennt vom Pulsieren: Das Pulsieren bestätigt eine *Zuordnung*
   * und entfällt im Bearbeiten-Modus, das Mitscrollen der Gegenliste muss
   * dagegen in **jedem** Modus stattfinden. Beides an einem Feld aufzuhängen,
   * hat genau das verhindert.
   */
  focusPersonId: number | null;
  focusOrigin: PulseOrigin | null;
  /**
   * Zähler, der bei jedem Klick steigt.
   *
   * Ohne ihn bliebe ein erneuter Klick auf **dieselbe** Zeile wirkungslos —
   * der Wert änderte sich nicht, und die Gegenseite spränge nicht zurück.
   */
  focusTick: number;
  /**
   * Bearbeiten-Modus aktiv? Dann ist jede Kachel fest „ihrem“ Schüler
   * zugeordnet — die Verknüpfungs-Animation (Pulsieren) entfällt.
   */
  isEditMode: boolean;
  /**
   * Schüler, dem das aufgenommene Webcam-Standbild zugeordnet werden soll.
   *
   * Die Aufnahme liegt im Webcam-Bereich, die Schülerzeile in der Liste — beide
   * kennen einander nicht. Der Wunsch wird deshalb über den Store gestellt (wie
   * die Kachel-Zuordnung auch) und vom Webcam-Bereich ausgeführt.
   */
  webcamTargetId: number | null;
  /**
   * Ob die Kachelansicht auf bearbeitete Fotos eingeschränkt ist.
   *
   * Nach einem Stapellauf über viele Fotos ist das Aufspüren der orangenen
   * Marken sonst Handarbeit. Der Schalter wirkt **nur auf die Anzeige** — der
   * Bestand und alle Zähler bleiben vollständig.
   */
  showEditedOnly: boolean;
  /**
   * Wen die geladenen Fotos meinen — Ergebnis des Trockenlaufs der
   * Zuordnung, **unabhängig von der Filterung**.
   *
   * Liegt hier, weil beide Seiten ihn brauchen: Die Kachelansicht füllt ihn,
   * die Filterleiste der Personenliste liest ihn.
   */
  candidateIds: number[];
  /**
   * Ob die Personenliste **aus den geladenen Fotos** aufgebaut wird.
   *
   * Die Gegenrichtung zur gefilterten Zuordnung: Statt die Fotos auf die
   * Filterung zu begrenzen, richtet sich die Liste nach den Fotos. Die
   * übrigen Filter sind dann wirkungslos.
   */
  isListFromPhotos: boolean;
}

/** Eine Teiländerung des Zustands, wie sie die Services berechnen. */
export type PhotoStagingPatch = Partial<PhotoStagingState>;
