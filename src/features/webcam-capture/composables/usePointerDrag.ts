import { onScopeDispose } from 'vue';

/** Rückgabe von {@link usePointerDrag}. */
export interface PointerDrag<M> {
  /** Beginnt ein Ziehen in der Art `mode` an der Zeigerposition von `event`. */
  begin(mode: M, event: PointerEvent): void;
}

/**
 * Verfolgt ein Ziehen mit dem Zeiger über das ganze Fenster: Ab `begin` meldet
 * jede Bewegung die Verschiebung seit dem Start in Anzeige-Pixeln, bis der
 * Zeiger losgelassen wird. Verlässt der Scope während eines Ziehens die
 * Anzeige, werden die Fenster-Listener trotzdem entfernt.
 *
 * @param onDrag - erhält Art des Ziehens und die Verschiebung seit dem Start
 * @param onBegin - wird beim Start aufgerufen (z. B. Ausgangszustand merken)
 */
export function usePointerDrag<M>(
  onDrag: (mode: M, dx: number, dy: number) => void,
  onBegin: () => void = (): void => undefined
): PointerDrag<M> {
  let mode: M | null = null;
  let startX = 0;
  let startY = 0;

  function onMove(event: PointerEvent): void {
    if (mode !== null) {
      onDrag(mode, event.clientX - startX, event.clientY - startY);
    }
  }

  function onUp(): void {
    mode = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }

  // Sicherheitsnetz: falls der Bereich während eines Ziehens verlassen wird.
  onScopeDispose(onUp);

  return {
    begin(next: M, event: PointerEvent): void {
      mode = next;
      startX = event.clientX;
      startY = event.clientY;
      onBegin();
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      event.preventDefault();
    },
  };
}
