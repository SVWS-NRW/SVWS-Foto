import { describe, it, expect } from 'vitest';
import { readSvwsToolsConfig } from './svws-tools-config';

const read = (config: unknown) => readSvwsToolsConfig({ SVWS_TOOLS_CONFIG: config });

describe('readSvwsToolsConfig', () => {
  it('liefert ohne Datei keine Vorbelegung', () => {
    expect(readSvwsToolsConfig({})).toEqual({ serverUrl: null, schema: null });
    expect(read(null)).toEqual({ serverUrl: null, schema: null });
    expect(read('https://svws.example')).toEqual({ serverUrl: null, schema: null });
  });

  it('übernimmt Adresse und Schema, ohne abschließenden Schrägstrich', () => {
    expect(read({ serverUrl: ' https://svws.example:8443/ ', schema: 'gym_abc' })).toEqual({
      serverUrl: 'https://svws.example:8443',
      schema: 'gym_abc',
    });
  });

  it('lässt ein leeres oder fehlendes Schema weg', () => {
    expect(read({ serverUrl: 'http://svws.example', schema: '' }).schema).toBeNull();
    expect(read({ serverUrl: 'http://svws.example' }).schema).toBeNull();
  });

  it('verwirft ungültige Adressen', () => {
    for (const serverUrl of [
      'ftp://svws.example',
      'https://svws.example/?a=1',
      'https://x#y',
      'kaputt',
      42,
      '',
    ]) {
      expect(read({ serverUrl }).serverUrl).toBeNull();
    }
  });

  it('verwirft Schemata mit unzulässigen Zeichen', () => {
    expect(read({ schema: 'gym abc' }).schema).toBeNull();
    expect(read({ schema: 'gym;drop' }).schema).toBeNull();
    expect(read({ schema: 7 }).schema).toBeNull();
  });
});
