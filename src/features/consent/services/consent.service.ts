import type { Einwilligungsart, PersonEinwilligung, PersonModus } from '@/shared/types/domain.types';

/**
 * Die Personentyp-Kennungen des SVWS-Katalogs. Sie stehen fest im Kern des
 * Servers (`PersonTyp`): 1 = Lehrer/Personal, 2 = Schüler, 3 = Erzieher.
 */
const PERSONTYP: Readonly<Record<PersonModus, number>> = { lehrer: 1, schueler: 2 };

/**
 * Welche Einwilligungsart das Foto-Badge auswertet. Die Arten sind im
 * SVWS-Server **frei definierbar** — jede Schule benennt sie anders („Foto“,
 * „Recht am Bild“, …). Deshalb ist die Zuordnung eine Einstellung und keine
 * Heuristik:
 *
 * - `'auto'` — die Anwendung rät anhand der Bezeichnung (Vorgabe).
 * - `'none'` — die Schule pflegt keine; das Badge bleibt aus.
 * - eine Zahl — die ID der gewählten Einwilligungsart.
 */
export type EinwilligungsartWahl = number | 'auto' | 'none';

/** Einwilligungsstatus einer Person zur Verwendung ihres Fotos. */
export type ConsentStatus =
  /** Einwilligung liegt vor. */
  | 'granted'
  /** Einwilligung wurde ausdrücklich verweigert. */
  | 'denied'
  /** Die Person wurde noch nicht gefragt. */
  | 'notAsked'
  /** Die Schule pflegt keine Foto-Einwilligungsart oder es liegt kein Datensatz vor. */
  | 'unknown';

/**
 * Stichwörter, über die eine Foto-Einwilligungsart **vermutet** wird — in
 * dieser Reihenfolge, das erste Treffer-Stichwort gewinnt.
 *
 * Die Einwilligungsarten sind im SVWS-Server frei definierbar; an einer Schule
 * heißt die Art „Foto“, an der nächsten „Recht am Bild“. Eine Stichwortliste
 * kann das nie sicher treffen — sie liefert deshalb nur den **Vorschlag**,
 * verbindlich ist die Einstellung (siehe {@link ConsentService.resolveEinwilligungsart}).
 */
const FOTO_KENNUNGEN = ['foto', 'bild', 'portrat', 'abbild', 'aufnahme'] as const;

/**
 * Wertet den Einwilligungsstatus "Verwendung Foto" aus.
 *
 * Der Status ist rein informativ: Er blockiert das Speichern nicht, sondern
 * wird als Badge an der Schülerzeile angezeigt. Ob und wie die Schule ihn
 * verbindlich auswertet, ist Sache ihres Datenschutzkonzepts.
 */
export class ConsentService {
  /**
   * Bestimmt die auszuwertende Einwilligungsart.
   *
   * Die Einstellung hat Vorrang; nur wenn keine getroffen wurde (`'auto'`) oder
   * die gespeicherte ID im Katalog nicht mehr vorkommt (anderes Schema, Art
   * gelöscht), greift die Stichwort-Vermutung. `'none'` heißt ausdrücklich
   * „keine“ und schaltet das Badge ab.
   *
   * @param arten - Katalog aller Einwilligungsarten der Schule
   * @param wahl - gespeicherte Einstellung
   */
  resolveEinwilligungsart(
    arten: readonly Einwilligungsart[],
    wahl: EinwilligungsartWahl,
    modus: PersonModus
  ): Einwilligungsart | null {
    if (wahl === 'none') {
      return null;
    }
    const matching = this.forPersonKind(arten, modus);
    if (typeof wahl === 'number') {
      return matching.find((art) => art.id === wahl) ?? this.findFotoEinwilligungsart(matching);
    }
    return this.findFotoEinwilligungsart(matching);
  }

  /**
   * Die Arten, die für einen Personenkreis gelten.
   *
   * Eine Art **ohne** gepflegten Personentyp zählt für beide: Das Feld ist im
   * Bestand vieler Schulen leer, und eine leere Auswahl wäre schlechter als
   * eine ungenaue.
   *
   * @param arten - Katalog aller Einwilligungsarten der Schule
   * @param modus - Personenkreis, für den ausgewertet wird
   */
  forPersonKind(arten: readonly Einwilligungsart[], modus: PersonModus): Einwilligungsart[] {
    return arten.filter((art) => art.idPersonTyp === null || art.idPersonTyp === PERSONTYP[modus]);
  }

  /**
   * Vermutet die Foto-Einwilligungsart anhand ihrer Bezeichnung — der
   * Vorschlag für die Einstellung, kein verlässlicher Treffer.
   *
   * @param arten - Katalog aller Einwilligungsarten der Schule
   * @returns die vermutete Art oder `null`, wenn keine passt
   */
  findFotoEinwilligungsart(arten: readonly Einwilligungsart[]): Einwilligungsart | null {
    for (const kennung of FOTO_KENNUNGEN) {
      const treffer = arten.find((art) => this.enthaelt(art, kennung));
      if (treffer !== undefined) {
        return treffer;
      }
    }
    return null;
  }

  /** Vergleicht Bezeichnung und Schlüssel ohne Rücksicht auf Umlaute und Groß-/Kleinschreibung. */
  private enthaelt(art: Einwilligungsart, kennung: string): boolean {
    return (
      this.normalize(art.bezeichnung).includes(kennung) || this.normalize(art.schluessel).includes(kennung)
    );
  }

  /** Kleinschreibung, Umlaute auf ihre Grundbuchstaben — „Porträt“ und „Portraet“ treffen beide. */
  private normalize(text: string): string {
    return text
      .toLowerCase()
      .replace(/ä/g, 'a')
      .replace(/ö/g, 'o')
      .replace(/ü/g, 'u')
      .replace(/ß/g, 'ss')
      .replace(/ae/g, 'a')
      .replace(/oe/g, 'o')
      .replace(/ue/g, 'u');
  }

  /**
   * Bestimmt den Foto-Einwilligungsstatus einer Person.
   *
   * SVWS führt zwei getrennte Angaben: **abgefragt** (wurde die Person
   * gefragt?) und **status** (hat sie zugestimmt?). Eine gesetzte Zustimmung
   * zählt hier **immer** als Einwilligung — auch wenn das Häkchen „abgefragt“
   * fehlt. In der Praxis pflegen Schulen häufig nur die Zustimmung; solche
   * Datensätze als „noch nicht abgefragt“ zu zeigen, wäre falsch.
   *
   * `abgefragt` unterscheidet folglich nur noch die beiden Fälle **ohne**
   * Zustimmung: ausdrücklich verweigert oder schlicht noch nicht gefragt.
   *
   * @param einwilligungen - alle Einwilligungen der Person
   * @param idFotoart - ID der Foto-Einwilligungsart, oder `null`, wenn unbekannt
   */
  getStatus(einwilligungen: readonly PersonEinwilligung[], idFotoart: number | null): ConsentStatus {
    if (idFotoart === null) {
      return 'unknown';
    }
    const entry = einwilligungen.find((einwilligung) => einwilligung.idEinwilligungsart === idFotoart);
    if (entry === undefined) {
      return 'unknown';
    }
    if (entry.status) {
      return 'granted';
    }
    return entry.abgefragt ? 'denied' : 'notAsked';
  }

  /**
   * Liefert einen kurzen, anzeigbaren Text zum Status.
   *
   * @param status - Ergebnis von {@link ConsentService.getStatus}
   */
  describe(status: ConsentStatus): string {
    const texte: Readonly<Record<ConsentStatus, string>> = {
      granted: 'Einwilligung zur Fotoverwendung liegt vor',
      denied: 'Einwilligung zur Fotoverwendung wurde verweigert',
      notAsked: 'Einwilligung zur Fotoverwendung wurde noch nicht abgefragt',
      unknown: 'Kein Einwilligungsdatensatz vorhanden oder keine Einwilligungsart gewählt',
    };
    return texte[status];
  }
}
