import { describe, expect, it } from 'vitest';
import { MarkdownRendererService } from './markdown-renderer.service';

describe('MarkdownRendererService', () => {
  const renderer = new MarkdownRendererService();

  it('rendert Markdown und entfernt Ereignisattribute', () => {
    const html = renderer.toSafeHtml('<img src=x onerror=alert(1)>**fett**');
    expect(html).toContain('<strong>fett</strong>');
    expect(html).not.toContain('onerror');
  });

  it('entfernt Skript-Elemente samt Inhalt', () => {
    const html = renderer.toSafeHtml('Text\n\n<script>alert(1)</script>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('alert');
    expect(html).toContain('Text');
  });

  it('entfernt javascript:-Links', () => {
    const html = renderer.toSafeHtml('[x](javascript:alert(1))');
    expect(html).not.toContain('javascript:');
  });
});

describe('MarkdownRendererService Links', () => {
  const renderer = new MarkdownRendererService();

  it('öffnet http(s)-Links in einem neuen Fenster ohne Rückbezug', () => {
    const html = renderer.toSafeHtml('[Seite](https://example.org/a)');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('lässt andere Links (Anker, mailto) unverändert', () => {
    const html = renderer.toSafeHtml('[Abschnitt](#teil) [Post](mailto:info@example.org)');
    expect(html).not.toContain('target=');
  });

  it('verändert die globale DOMPurify-Instanz nicht', async () => {
    renderer.toSafeHtml('[Seite](https://example.org)');
    const { default: DOMPurify } = await import('dompurify');
    expect(DOMPurify.sanitize('<a href="https://example.org">x</a>')).not.toContain('target=');
  });
});

describe('MarkdownRendererService Titel', () => {
  const renderer = new MarkdownRendererService();

  it('entfernt auf Wunsch die führende Überschrift erster Ebene', () => {
    const html = renderer.toSafeHtml('# Datenschutzhinweise\n\nText\n\n## Abschnitt', {
      dropLeadingTitle: true,
    });
    expect(html).not.toContain('<h1');
    expect(html).toContain('<h2');
    expect(html).toContain('Text');
  });

  it('behält die Überschrift ohne die Option', () => {
    expect(renderer.toSafeHtml('# Titel\n\nText')).toContain('<h1');
  });

  it('lässt eine spätere Überschrift erster Ebene stehen', () => {
    const html = renderer.toSafeHtml('Einleitung\n\n# Später', { dropLeadingTitle: true });
    expect(html).toContain('<h1');
  });
});
