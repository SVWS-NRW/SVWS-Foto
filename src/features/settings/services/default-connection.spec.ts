import { describe, it, expect, vi, afterEach } from 'vitest';
import { defaultConnection } from './default-connection';

afterEach(() => vi.unstubAllGlobals());

describe('defaultConnection', () => {
  it('füllt die Serveradresse mit der Herkunft der Web-App vor', () => {
    vi.stubGlobal('location', { protocol: 'https:', origin: 'https://schule.example' });
    expect(defaultConnection().baseUrl).toBe('https://schule.example');
  });

  it('füllt auch bei http: die Herkunft vor (gleicher Ursprung wie der Server)', () => {
    vi.stubGlobal('location', { protocol: 'http:', origin: 'http://schule.example:8080' });
    expect(defaultConnection().baseUrl).toBe('http://schule.example:8080');
  });

  it('nimmt bei file: nur das Protokoll', () => {
    vi.stubGlobal('location', { protocol: 'file:', origin: 'null' });
    expect(defaultConnection().baseUrl).toBe('https://');
  });

  it('übernimmt die Vorbelegung der SVWS-Tools vor der Herkunft', () => {
    vi.stubGlobal('location', { protocol: 'http:', origin: 'http://127.0.0.1:47831' });
    vi.stubGlobal('SVWS_TOOLS_CONFIG', { serverUrl: 'https://svws.schule.example', schema: 'gymabc' });
    const connection = defaultConnection();
    expect(connection.baseUrl).toBe('https://svws.schule.example');
    expect(connection.schema).toBe('gymabc');
    expect(connection.username).toBe('');
    expect(connection.password).toBeNull();
  });

  it('ohne gültige Vorbelegung bleibt es bei der Herkunft', () => {
    vi.stubGlobal('location', { protocol: 'https:', origin: 'https://schule.example' });
    vi.stubGlobal('SVWS_TOOLS_CONFIG', { serverUrl: 'ftp://x', schema: 'a b' });
    expect(defaultConnection()).toMatchObject({ baseUrl: 'https://schule.example', schema: '' });
  });
});
