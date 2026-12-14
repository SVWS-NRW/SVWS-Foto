/** Ein Katalogeintrag mit Kennung — Klasse oder Kurs. */
export interface KatalogEintrag {
  readonly id: number;
  readonly kuerzel: string;
}

/**
 * Behandelt mehrfach geführte Kennungen in den Katalogen eines Abschnitts.
 *
 * Der SVWS-Katalog eines Abschnitts kann dieselbe Klasse mehrfach führen
 * (etwa je Jahrgangszuordnung); in der Auswahlliste stünde dann zweimal „5a“,
 * und niemand könnte die beiden unterscheiden. Angezeigt wird deshalb jede
 * Kennung einmal — gefiltert wird trotzdem über alle dahinterliegenden IDs.
 */
export class KatalogKennungService {
  /**
   * Fasst Einträge gleicher Kennung zu einem zusammen — der erste gewinnt.
   *
   * @param eintraege - Katalogeinträge in Anzeigereihenfolge
   * @returns je Kennung der erste Eintrag, Reihenfolge bleibt erhalten
   */
  uniqueByKennung<T extends KatalogEintrag>(entries: readonly T[]): T[] {
    const gesehen = new Set<string>();
    return entries.filter((entry) => {
      const kennung = this.kennung(entry);
      if (gesehen.has(kennung)) {
        return false;
      }
      gesehen.add(kennung);
      return true;
    });
  }

  /**
   * Alle IDs, die zur Kennung des gewählten Eintrags gehören — `null`, wenn
   * nichts gewählt ist.
   *
   * Gegenstück zu {@link uniqueByKennung}: Dort wird eine mehrfach vorkommende
   * Kennung zu **einem** Eintrag zusammengefasst; hier wird sichergestellt, dass
   * die Filterung trotzdem **alle** dahinterliegenden Einträge erfasst. Ohne das
   * verschwänden die Schüler der ausgeblendeten Zwillinge aus der Liste.
   *
   * @param eintraege - vollständiger Katalog
   * @param id - gewählte ID oder `null`
   */
  gleichbenannteIds(entries: readonly KatalogEintrag[], id: number | null): ReadonlySet<number> | null {
    if (id === null) {
      return null;
    }
    const selected = entries.find((entry) => entry.id === id);
    if (selected === undefined) {
      return new Set([id]);
    }
    const kennung = this.kennung(selected);
    return new Set(entries.filter((entry) => this.kennung(entry) === kennung).map((entry) => entry.id));
  }

  /** Vergleichsform einer Kennung: ohne Rand-Leerzeichen, Groß-/Kleinschreibung egal. */
  private kennung(entry: KatalogEintrag): string {
    const kuerzel = entry.kuerzel.trim().toLowerCase();
    return kuerzel === '' ? `#${entry.id}` : kuerzel;
  }
}
