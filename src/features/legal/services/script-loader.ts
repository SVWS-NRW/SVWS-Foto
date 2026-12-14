/**
 * Lädt ein Skript per `<script>`-Element nach.
 *
 * @param url Adresse, relativ zur aktuellen Seite.
 * @returns Erfüllt, sobald das Skript geladen ist; weist ab, wenn es fehlt oder die
 *   Adresse nicht zur eigenen Herkunft gehört (Schema, `//`, fremder Ursprung).
 */
export function loadScript(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const resolved = resolveSameOrigin(url);
    if (resolved === null) {
      reject(new Error(`Skript „${url}“ ist keine relative Adresse der eigenen Herkunft.`));
      return;
    }
    const script = document.createElement('script');
    script.src = resolved;
    script.async = true;
    script.onload = (): void => {
      script.remove();
      resolve();
    };
    script.onerror = (): void => {
      script.remove();
      reject(new Error(`Skript „${url}“ konnte nicht geladen werden.`));
    };
    document.head.appendChild(script);
  });
}

/** Löst die Adresse gegen die Seite auf; `null`, wenn sie nicht relativ ist oder die Herkunft wechselt. */
function resolveSameOrigin(url: string): string | null {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || /^[/\\]{2}/.test(url)) return null;
  const resolved = new URL(url, window.location.href);
  return resolved.origin === window.location.origin ? resolved.toString() : null;
}
