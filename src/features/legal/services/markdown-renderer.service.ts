import createDOMPurify, { type DOMPurify } from 'dompurify';
import { marked } from 'marked';

/** Optionen für {@link MarkdownRendererService.toSafeHtml}. */
export interface RenderOptions {
  /**
   * Entfernt eine Überschrift erster Ebene am Anfang. Der Dialog zeigt den Titel
   * schon in seiner Kopfzeile; die Markdown-Datei behält ihn für GitHub.
   */
  readonly dropLeadingTitle?: boolean;
}

/** Überschrift erster Ebene (`# Titel`) ganz am Anfang des Textes. */
const LEADING_TITLE = /^\s*#[ \t]+[^\n]*(?:\n|$)/;

/**
 * Eigene DOMPurify-Instanz mit dem Link-Hook. Eine eigene Instanz, damit der
 * Hook nicht an der globalen hängt und andere Nutzer von DOMPurify nicht verändert.
 */
function createPurifier(): DOMPurify {
  const purifier = createDOMPurify(window);
  purifier.addHook('afterSanitizeAttributes', (node) => {
    // Externe Links öffnen im Browser bzw. Standardbrowser, nie im App-Fenster;
    // `noopener` trennt die geöffnete Seite von der Anwendung.
    if (node instanceof HTMLAnchorElement && /^https?:\/\//i.test(node.getAttribute('href') ?? '')) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
  return purifier;
}

/** Wandelt Markdown in HTML um, das gefahrlos angezeigt werden kann. */
export class MarkdownRendererService {
  private readonly purifier = createPurifier();

  /**
   * Rendert Markdown und entfernt aktive Inhalte (Skripte, Ereignisattribute).
   * http(s)-Links bekommen `target="_blank"` und `rel="noopener noreferrer"`.
   *
   * @param markdown Quelltext, auch mit eingestreutem HTML.
   * @param options siehe {@link RenderOptions}
   * @returns Bereinigtes HTML.
   */
  toSafeHtml(markdown: string, options: RenderOptions = {}): string {
    const source = options.dropLeadingTitle === true ? markdown.replace(LEADING_TITLE, '') : markdown;
    return this.purifier.sanitize(marked.parse(source, { async: false }));
  }
}
