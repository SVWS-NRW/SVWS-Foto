/** Eine Rückmeldung als Toast — dieselbe Form, die PrimeVue erwartet. */
export interface FeedbackToast {
  readonly severity: 'success' | 'warn' | 'error';
  readonly summary: string;
  readonly detail?: string;
  readonly life: number;
}

/** Ergebnis eines Löschlaufs, wie es die Löschung meldet. */
export interface RemovalOutcome {
  readonly deleted: number;
  readonly errorMessage: string | null;
}

/** Name einer Person für Rückfragen. */
export interface NamedPerson {
  readonly nachname: string;
  readonly vorname: string;
}

/**
 * Texte der Personenliste rund um gespeicherte Fotos: Rückmeldungen nach
 * Löschen und Herunterladen, Beschriftungen der Lösch-Schaltfläche.
 */
export class PersonPhotoFeedbackService {
  /**
   * Bezeichnung des Personenkreises für Meldungen und die Zählzeile.
   *
   * @param isTeacherMode - ob gerade Lehrkräfte bearbeitet werden
   */
  personNoun(isTeacherMode: boolean): string {
    return isTeacherMode ? 'Lehrkräfte' : 'Schüler:innen';
  }

  /**
   * Der Name, den die Lösch-Rückfrage nennt — `null`, wenn die Person nicht
   * (mehr) in der Liste steht.
   *
   * @param person - die Zeile der Person, sofern vorhanden
   */
  deletionName(person: NamedPerson | undefined): string | null {
    return person === undefined ? null : `${person.nachname}, ${person.vorname}`;
  }

  /**
   * Rückmeldung nach einem Löschlauf. Ein Abbruch nennt, wie viele Fotos vorher
   * schon gelöscht wurden — die sind auf dem Server tatsächlich weg.
   *
   * @param outcome - gelöschte Anzahl und ggf. Fehlermeldung
   */
  deletion(outcome: RemovalOutcome): FeedbackToast {
    if (outcome.errorMessage !== null) {
      return {
        severity: 'error',
        summary: `${outcome.deleted} Foto(s) gelöscht, dann abgebrochen`,
        detail: outcome.errorMessage,
        life: 6000,
      };
    }
    return { severity: 'success', summary: `${outcome.deleted} Foto(s) gelöscht`, life: 4000 };
  }

  /**
   * Rückmeldung nach „Speichern unter…" — `null`, wenn es nichts zu melden
   * gibt (etwa weil der Anwender die Dateiauswahl abgebrochen hat).
   *
   * @param isSaved - ob die Datei geschrieben wurde
   * @param errorMessage - Meldung eines Fehlschlags, sonst `null`
   * @param nachname - Nachname der Person für die Erfolgsmeldung
   */
  download(isSaved: boolean, errorMessage: string | null, nachname: string): FeedbackToast | null {
    if (!isSaved && errorMessage !== null) {
      return { severity: 'warn', summary: 'Foto nicht gespeichert', detail: errorMessage, life: 6000 };
    }
    return isSaved ? { severity: 'success', summary: `Foto von ${nachname} gespeichert`, life: 3000 } : null;
  }

  /**
   * Tooltip der Schaltfläche „Fotos der Filterung löschen…".
   *
   * @param countWithFoto - Personen der Filterung mit gespeichertem Foto
   */
  deleteFilteredTitle(countWithFoto: number): string {
    return countWithFoto === 0
      ? 'In der aktuellen Filterung ist kein gespeichertes Foto vorhanden'
      : `Löscht die gespeicherten Fotos von ${countWithFoto} Personen`;
  }
}
