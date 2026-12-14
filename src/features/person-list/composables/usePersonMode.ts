import { computed, type ComputedRef } from 'vue';
import { usePersonModeStore } from '@/stores/person-mode.store';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { useSessionStore } from '@/stores/session.store';
import type { PersonModus } from '@/shared/types/domain.types';
import { usePersonList } from './usePersonList';

/** Ein Eintrag des Umschalters. */
export interface PersonModeOption {
  readonly value: PersonModus;
  readonly text: string;
  readonly icon: string;
  /** Gesperrt, wenn die passende SVWS-Kompetenz fehlt. */
  readonly disabled: boolean;
  /** Begründung für die Sperre — steht als Titel am Eintrag. */
  readonly grund: string;
}

/** Rückgabe von {@link usePersonMode}. */
export interface PersonMode {
  readonly modus: ComputedRef<PersonModus>;
  readonly optionen: ComputedRef<PersonModeOption[]>;
  /** Ob in dieser Sitzung Fotos zugeordnet sind, die ein Wechsel verwerfen würde. */
  readonly hasOpenAssignments: ComputedRef<boolean>;
  /** Wechselt den Personenkreis und lädt dessen Bestand nach. */
  switchMode(target: PersonModus): Promise<void>;
}

/**
 * Die Beschriftung der beiden Kreise samt der Kompetenz, die sie verlangen.
 *
 * Der SVWS-Name steht in der Begründung, damit die Administration das fehlende
 * Recht ohne Rückfrage vergeben kann — dieselbe Überlegung wie bei der
 * Anmeldung.
 */
const OPTIONS: ReadonlyArray<{ value: PersonModus; text: string; icon: string; competence: string }> = [
  { value: 'schueler', text: 'Schüler', icon: 'pi pi-users', competence: 'SCHUELER_INDIVIDUALDATEN_AENDERN' },
  { value: 'lehrer', text: 'Lehrkräfte', icon: 'pi pi-id-card', competence: 'LEHRERDATEN_AENDERN' },
];

/**
 * Baut den Eintrag des Umschalters — samt Begründung, falls er gesperrt ist.
 *
 * @param eintrag - Beschriftung und verlangte Kompetenz
 * @param allowed - ob der Benutzer diesen Kreis bearbeiten darf
 */
function buildOption(entry: (typeof OPTIONS)[number], allowed: boolean): PersonModeOption {
  return {
    value: entry.value,
    text: entry.text,
    icon: entry.icon,
    disabled: !allowed,
    grund: allowed
      ? `Fotos der ${entry.text} bearbeiten`
      : `Keine Berechtigung: Dem Benutzer fehlt die Kompetenz ${entry.competence}.`,
  };
}

/**
 * Der Wechsel des Personenkreises.
 *
 * Ein Wechsel ist mehr als ein Ansichtswechsel: Die Zuordnungen der laufenden
 * Sitzung zeigen auf Kennungen der **alten** Liste. Sie werden deshalb
 * verworfen — die Nachfrage davor führt die Oberfläche
 * ({@link ../components/PersonModeSwitch.vue | PersonModeSwitch}), damit die
 * Entscheidung dort bleibt, wo sie sichtbar ist.
 *
 * Die Kacheln selbst räumt der Foto-Bereich auf: Ihm gehören die Objekt-URLs.
 */
export function usePersonMode(): PersonMode {
  const mode = usePersonModeStore();
  const staging = usePhotoStagingStore();
  const session = useSessionStore();
  const personList = usePersonList();

  const modus = computed(() => mode.modus);

  const optionen = computed<PersonModeOption[]>(() =>
    OPTIONS.map((entry) => buildOption(entry, session.canEdit(entry.value)))
  );

  /** Ob in dieser Sitzung Fotos zugeordnet sind, die ein Wechsel verwerfen würde. */
  const hasOpenAssignments = computed(() => staging.assignedCount > 0);

  /**
   * Wechselt den Personenkreis und lädt dessen Bestand nach.
   *
   * Ein gesperrter Kreis wird still abgelehnt: Die Oberfläche zeigt ihn bereits
   * als gesperrt, ein zusätzlicher Fehler wäre Lärm.
   *
   * @param ziel - der gewünschte Personenkreis
   */
  async function switchMode(target: PersonModus): Promise<void> {
    if (target === mode.modus || !session.canEdit(target)) {
      return;
    }
    staging.clearSelection();
    staging.selectPerson(null);
    mode.setModus(target);
    await personList.ensureLoaded();
  }

  return { modus, optionen, hasOpenAssignments, switchMode };
}
