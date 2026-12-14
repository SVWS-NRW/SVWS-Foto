/** Dauer des Pulses: 5 Durchläufe zu je 0,5 s. */
const PULSE_DURATION_MS = 2500;

let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * Der eine Zeitgeber, der den Puls einer Verknüpfung wieder ausblendet. Er liegt
 * auf Modulebene, weil es immer nur einen Puls gibt; ein neuer ersetzt den alten.
 */
export const pulseTimer = {
  /** Startet den Zeitgeber neu; `onEnd` blendet den Puls aus. */
  restart(onEnd: () => void): void {
    clearTimeout(timer);
    timer = setTimeout(onEnd, PULSE_DURATION_MS);
  },
  /** Bricht einen laufenden Puls ab (beim Abmelden). */
  cancel(): void {
    clearTimeout(timer);
    timer = undefined;
  },
};
