/**
 * Das Sammel-Speichern wurde abgebrochen, nachdem der Server einen Block
 * abgelehnt hat — und zwar **nach** bereits gespeicherten Blöcken.
 *
 * Ein Block gelingt ganz oder gar nicht, danach ist Schluss. Wie viele Fotos
 * vorher schon auf dem Server stehen, muss der Anwender erfahren: Sonst weiß
 * niemand, welchen Stand SVWS hat.
 */
export class BatchSaveAbortedError extends Error {
  /**
   * @param savedCount - Anzahl der Fotos aus den Blöcken, die der Server angenommen hat
   * @param cause - der Fehler des abgelehnten Blocks
   * @param savedPersonIds - Kennungen der Personen, deren Foto schon gespeichert
   *   (bzw. entkoppelt) ist — damit die Ansicht sie wie nach vollem Erfolg
   *   behandeln kann und ein zweiter Versuch sie nicht erneut schreibt
   */
  constructor(
    readonly savedCount: number,
    override readonly cause: unknown,
    readonly savedPersonIds: readonly number[] = []
  ) {
    super(`Sammel-Speichern nach ${savedCount} gespeicherten Fotos abgebrochen.`);
    this.name = 'BatchSaveAbortedError';
  }

  /**
   * Formuliert die Anwendermeldung.
   *
   * @param messageOf - übersetzt den zugrunde liegenden Fehler in Anwendertext
   */
  describeWith(messageOf: (cause: unknown) => string): string {
    const saved =
      this.savedCount === 1 ? '1 Foto wurde gespeichert' : `${this.savedCount} Fotos wurden gespeichert`;
    return `${saved}, danach lehnte der Server ab: ${messageOf(this.cause)}`;
  }
}
