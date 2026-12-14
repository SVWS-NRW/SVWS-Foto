import type { SvwsFotoBridge } from '@/shared/platform/electron-bridge.types';

const OWN_FILE = 'impressum.js';
const EXAMPLE_FILE = 'impressum.example.js';

/** Das Impressum liegt als Skript vor, das diese globale Variable setzt. */
type ImpressumScope = typeof globalThis & { __IMPRESSUM_MARKDOWN__?: unknown };

const NOT_FOUND_MESSAGE =
  'Weder „impressum.js“ noch „impressum.example.js“ wurden gefunden. ' +
  'Bitte „impressum.example.js“ in „impressum.js“ umbenennen und die Schuldaten eintragen.';

/**
 * Holt das Impressum der Schule als Markdown.
 *
 * Gesucht wird zuerst die eigene `impressum.js`, danach das mitgelieferte
 * Beispiel. In der Desktop-Anwendung liest die Brücke die Datei neben dem
 * Programm; im Browser wird sie als Skript nachgeladen.
 */
export class ImpressumLoaderService {
  /**
   * @param bridge Electron-Brücke oder `null` im Browser.
   * @param loadScript Lädt ein Skript von einer Adresse relativ zur Seite.
   */
  constructor(
    private readonly bridge: SvwsFotoBridge | null,
    private readonly loadScript: (url: string) => Promise<void>
  ) {}

  /**
   * Lädt das Impressum.
   *
   * @returns Markdown-Text.
   * @throws Error mit Anwendertext, wenn weder die eigene Datei noch das Beispiel brauchbar ist.
   */
  async load(): Promise<string> {
    const own = this.bridge ? await this.readFromDesktop() : await this.fromScript(OWN_FILE);
    const text = own ?? (await this.fromScript(EXAMPLE_FILE));
    if (text === null) throw new Error(NOT_FOUND_MESSAGE);
    return text;
  }

  /** Liest die Datei neben dem Programm; `null`, wenn sie fehlt oder unbrauchbar ist. */
  private async readFromDesktop(): Promise<string | null> {
    try {
      const source = await this.bridge?.readImpressum();
      return typeof source === 'string' ? extractMarkdown(source) : null;
    } catch {
      return null;
    }
  }

  /** Lädt ein Skript und liest den gesetzten Text; `null`, wenn es fehlt oder keinen Text setzt. */
  private async fromScript(file: string): Promise<string | null> {
    const scope = globalThis as ImpressumScope;
    delete scope.__IMPRESSUM_MARKDOWN__;
    try {
      await this.loadScript(file);
    } catch {
      return null;
    }
    const text = scope.__IMPRESSUM_MARKDOWN__;
    delete scope.__IMPRESSUM_MARKDOWN__;
    return typeof text === 'string' && text.trim() !== '' ? text : null;
  }
}

const SIMPLE_ESCAPES: Readonly<Record<string, string>> = {
  n: '\n',
  t: '\t',
  r: '\r',
  b: '\b',
  f: '\f',
  v: '\v',
  '0': '\0',
};

/**
 * Löst eine Escape-Folge wie in einem JS-Template-Literal auf.
 *
 * @param source Gesamter Quelltext.
 * @param index Position des Backslash.
 * @returns Zeichen und Länge der Folge einschließlich Backslash.
 */
function readEscape(source: string, index: number): { text: string; length: number } {
  const char = source.charAt(index + 1);
  const hex = /^u\{([0-9a-fA-F]{1,6})\}|^u([0-9a-fA-F]{4})|^x([0-9a-fA-F]{2})/.exec(
    source.slice(index + 1, index + 10)
  );
  if (hex) {
    const code = parseInt(hex[1] ?? hex[2] ?? hex[3] ?? '0', 16);
    if (code <= 0x10ffff) return { text: String.fromCodePoint(code), length: 1 + hex[0].length };
  }
  if (char === '\n') return { text: '', length: 2 };
  return { text: SIMPLE_ESCAPES[char] ?? char, length: 2 };
}

/**
 * Zieht den Markdown-Text aus dem Quelltext einer `impressum.js`
 * (`window.__IMPRESSUM_MARKDOWN__ = \`…\``), ohne die Datei auszuführen.
 * Liest wie ein Template-Literal bis zum ersten unmaskierten Backtick.
 */
function extractMarkdown(source: string): string | null {
  const start = /__IMPRESSUM_MARKDOWN__\s*=\s*`/.exec(source);
  if (!start) return null;
  let text = '';
  let index = start.index + start[0].length;
  while (index < source.length) {
    const char = source.charAt(index);
    if (char === '`') return text.trim() === '' ? null : text;
    if (char === '\\') {
      const escape = readEscape(source, index);
      text += escape.text;
      index += escape.length;
    } else {
      text += char;
      index += 1;
    }
  }
  return null;
}
