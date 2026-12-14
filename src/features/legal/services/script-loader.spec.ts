import { afterEach, describe, expect, it } from 'vitest';
import { loadScript } from './script-loader';

describe('loadScript', () => {
  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('hängt ein Skript an und erfüllt nach dem Laden', async () => {
    const pending = loadScript('impressum.js');
    const script = document.head.querySelector('script');
    expect(script?.src).toMatch(/impressum\.js$/);
    script?.dispatchEvent(new Event('load'));
    await expect(pending).resolves.toBeUndefined();
    expect(document.head.querySelector('script')).toBeNull();
  });

  it('weist ab, wenn das Skript fehlt', async () => {
    const pending = loadScript('fehlt.js');
    document.head.querySelector('script')?.dispatchEvent(new Event('error'));
    await expect(pending).rejects.toThrow('fehlt.js');
    expect(document.head.querySelector('script')).toBeNull();
  });

  it.each([
    'https://fremd.example/x.js',
    'http://localhost/x.js',
    '//fremd.example/x.js',
    '\\\\fremd\\x.js',
    'data:text/javascript,1',
    'javascript:alert(1)',
  ])('weist %s ab, ohne ein Skript anzuhängen', async (url) => {
    await expect(loadScript(url)).rejects.toThrow('relative Adresse');
    expect(document.head.querySelector('script')).toBeNull();
  });

  it('lässt relative Pfade mit Unterordner zu', async () => {
    const pending = loadScript('./sub/impressum.js');
    document.head.querySelector('script')?.dispatchEvent(new Event('load'));
    await expect(pending).resolves.toBeUndefined();
  });
});
