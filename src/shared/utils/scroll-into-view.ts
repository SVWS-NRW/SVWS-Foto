/** `Element` mit dem (nicht-standardisierten, in Chromium vorhandenen) `scrollIntoViewIfNeeded`. */
interface MaybeScrollIfNeeded extends Element {
  scrollIntoViewIfNeeded?: (centerIfNeeded?: boolean) => void;
}

/**
 * Scrollt ein Element nur dann in den sichtbaren Bereich, wenn es gerade **nicht**
 * (vollständig) sichtbar ist. Nutzt `scrollIntoViewIfNeeded` (Chromium/Electron),
 * mit `scrollIntoView({ block: 'nearest' })` als Rückfallebene.
 *
 * @param element - Zielelement (oder `null`/`undefined` -> passiert nichts)
 */
export function scrollIntoViewIfNeeded(element: Element | null | undefined): void {
  if (!element) {
    return;
  }
  const candidate = element as MaybeScrollIfNeeded;
  if (typeof candidate.scrollIntoViewIfNeeded === 'function') {
    candidate.scrollIntoViewIfNeeded(true);
  } else {
    element.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}
