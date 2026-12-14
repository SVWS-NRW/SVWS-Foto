import { describe, it, expect } from 'vitest';
import { LoginFormService } from './login-form.service';

const service = new LoginFormService();

describe('LoginFormService.isUnencrypted', () => {
  it.each(['http://svws.schule.local', 'HTTP://192.168.0.10:8443', ' http://svws/ '])(
    'erkennt %s als unverschlüsselt',
    (url) => {
      expect(service.isUnencrypted(url)).toBe(true);
    }
  );

  it.each([
    'https://svws.schule.local',
    'http://localhost:1420',
    'http://127.0.0.1',
    'http://[::1]:8080',
    'https://',
    '',
    'svws.schule.local',
  ])('meldet bei %s keine unverschlüsselte Verbindung', (url) => {
    expect(service.isUnencrypted(url)).toBe(false);
  });
});

describe('LoginFormService.isSameConnection', () => {
  const gespeichert = { baseUrl: 'https://svws.test', schema: 'gymabc', username: 'lehrer' };

  it('hält Server, Schema und Benutzer trotz Leerzeichen und Schrägstrich für gleich', () => {
    expect(
      service.isSameConnection(gespeichert, {
        baseUrl: ' https://SVWS.test/ ',
        schema: 'gymabc ',
        username: ' lehrer',
      })
    ).toBe(true);
  });

  it.each([{ baseUrl: 'https://fremd.test' }, { schema: 'andere' }, { username: 'admin' }])(
    'erkennt eine geänderte Verbindung (%o)',
    (aenderung) => {
      expect(service.isSameConnection(gespeichert, { ...gespeichert, ...aenderung })).toBe(false);
    }
  );
});
