import type { BenutzerKompetenz, BenutzerKompetenzGruppe } from '@/shared/api/benutzer-api.service';
import type { AngemeldeterBenutzer, PersonModus } from '@/shared/types/domain.types';

/**
 * Gruppen-Bezeichnungen, unter denen SVWS die beiden Personenkreise führt.
 *
 * Beide Gruppen enthalten je eine Kompetenz „Ändern“; erst die Gruppe
 * unterscheidet, wessen Daten damit geschrieben werden dürfen.
 */
const GRUPPE: Record<PersonModus, string> = {
  schueler: 'individualdaten',
  lehrer: 'lehrerdaten',
};

/**
 * Wortstämme, an denen die **schreibende** Kompetenz der Gruppe erkannt wird.
 *
 * Mehrere, weil der Katalogtext zur Serverversion gehört und nicht zum
 * Datenvertrag: Ein einzelner Suchbegriff, der eine Version später nicht mehr
 * passt, spräche dem Benutzer das Recht ab, das er tatsächlich hat.
 */
const KOMPETENZ_SCHREIBEND = ['ndern', 'bearbeit', 'schreib'] as const;

/**
 * Entscheidet, ob ein angemeldeter Benutzer Fotos eines Personenkreises
 * schreiben darf.
 *
 * Maßgeblich sind zwei SVWS-Kompetenzen: `SCHUELER_INDIVIDUALDATEN_AENDERN`
 * („Schüler Individualdaten / Ändern“) und `LEHRERDATEN_AENDERN`
 * („Lehrerdaten / Ändern“). Ohne die passende lässt der Server kein Foto
 * schreiben. Mindestens **eine** von beiden ist Voraussetzung für die
 * Anmeldung — welcher Modus damit gedeckt ist, entscheidet sich je Modus.
 *
 * Ihre numerischen IDs stehen **nicht** in der OpenAPI-Spezifikation (siehe
 * docs/adr/0010) — der Katalog liefert je Eintrag nur `id`, `gruppe_id`
 * und `bezeichnung`, keinen stabilen Namen. Sie werden deshalb zur Laufzeit
 * über Gruppen- und Kompetenzbezeichnung aufgelöst statt über geratene Zahlen.
 *
 * @remarks Umlaute werden bewusst nicht verglichen (`ndern` statt `Ändern`),
 *          da die Katalogtexte je nach Serverversion unterschiedlich kodiert
 *          ausgeliefert werden können.
 */
export class PhotoPermissionService {
  /**
   * Ermittelt die ID der Kompetenz „… ändern“ des jeweiligen Personenkreises.
   *
   * @param modus - Schüler- oder Lehrerkreis
   * @param kompetenzen - vollständiger Kompetenzkatalog des Servers
   * @param gruppen - Katalog der Kompetenzgruppen
   * @returns die Kompetenz-ID oder `null`, wenn sie im Katalog fehlt
   */
  findAendernId(
    modus: PersonModus,
    kompetenzen: readonly BenutzerKompetenz[],
    gruppen: readonly BenutzerKompetenzGruppe[]
  ): number | null {
    const gruppe = gruppen.find((entry) => this.contains(entry.bezeichnung, GRUPPE[modus]));
    if (gruppe === undefined) {
      return null;
    }
    const kompetenz = kompetenzen.find(
      (entry) =>
        entry.idGruppe === gruppe.id &&
        KOMPETENZ_SCHREIBEND.some((wortstamm) => this.contains(entry.bezeichnung, wortstamm))
    );
    return kompetenz?.id ?? null;
  }

  /**
   * Prüft, ob der Benutzer Fotos speichern darf.
   *
   * Administratoren dürfen immer. Lässt sich die Kompetenz im Katalog nicht
   * auflösen (`null`), wird konservativ verweigert.
   *
   * @param benutzer - angemeldeter Benutzer inkl. seiner Kompetenz-IDs
   * @param idKompetenz - Ergebnis von {@link findAendernId}
   */
  canEditFotos(benutzer: AngemeldeterBenutzer, idKompetenz: number | null): boolean {
    if (benutzer.istAdmin) {
      return true;
    }
    if (idKompetenz === null) {
      return false;
    }
    return benutzer.kompetenzen.includes(idKompetenz);
  }

  private contains(text: string, needle: string): boolean {
    return text.toLowerCase().includes(needle.toLowerCase());
  }
}
