import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_INFO } from './app-info';

describe('APP_INFO', () => {
  it('nennt denselben Urheber wie die LICENSE-Datei, dazu BSD-3-Clause', () => {
    const license = readFileSync(resolve(process.cwd(), 'LICENSE'), 'utf8');
    const match = /Copyright \(c\) (\d{4}), (.+)/.exec(license);

    expect(match).not.toBeNull();
    expect(APP_INFO.copyright).toBe(`© ${match?.[1]} ${match?.[2]?.trim()} · BSD-3-Clause`);
  });
});
