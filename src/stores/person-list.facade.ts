import type { PersonEintrag } from '@/shared/types/domain.types';
import { usePersonModeStore } from './person-mode.store';
import { useStudentListStore } from './student-list.store';
import { useTeacherListStore } from './teacher-list.store';

/**
 * Was beide Listen-Stores gemeinsam haben: den Fotostatus einer Person und
 * seine Fortschreibung.
 *
 * Bewusst schmal. Alles Übrige — Kataloge, Abschnitt, Sichtbarkeitsstufen —
 * gehört genau einem der beiden Personenkreise und hat hier nichts verloren.
 */
export interface PersonListStore {
  /** Steigt bei jeder Änderung eines gespeicherten Fotos. */
  readonly fotoVersion: number;
  /** Die Personen der Liste (ungefiltert, so wie geladen). */
  readonly persons: readonly PersonEintrag[];
  /** IDs derer, an denen ein Foto hängt. */
  readonly fotoStatus: ReadonlySet<number>;
  /** Vermerkt ein neu gespeichertes Foto. */
  markHasFoto(id: number): void;
  /** Vermerkt ein gelöschtes Foto. */
  markHasNoFoto(id: number): void;
}

/**
 * Der Listen-Store des **aktiven** Personenkreises.
 *
 * Vorschau, Editor und Löschweg fragen nur nach dem Fotostatus — welcher Store
 * ihn führt, ist ihre Sache nicht. Ohne diese Weiche landete ein im
 * Lehrermodus gespeichertes Foto im Schüler-Store: Die Ampel bliebe rot, und
 * ein zufällig gleich nummerierter Schüler bekäme sie grün.
 *
 * @remarks Muss **innerhalb** einer reaktiven Auswertung aufgerufen werden
 *          (Computed, Watcher, Ereignis), damit ein Moduswechsel sie neu
 *          bewertet — nicht einmalig in `setup()` festhalten.
 */
export function usePersonListStore(): PersonListStore {
  return usePersonModeStore().isTeacherMode ? useTeacherListStore() : useStudentListStore();
}
