import { describe, expect, it } from 'vitest';
import { ApiErrorMessageService } from './api-error-message.service';
import { SvwsApiError } from './svws-api-error';

const service = new ApiErrorMessageService();
const err = (status: number | null, detail?: string): SvwsApiError =>
  new SvwsApiError('GET /x', status, 'technisch', detail);

describe('ApiErrorMessageService.toMessage', () => {
  it('unterscheidet falsches Kennwort, fehlende Kompetenz und unerreichbaren Server', () => {
    const messages = [err(401), err(403), err(null)].map((e) => service.toMessage(e));
    expect(new Set(messages).size).toBe(3);
    expect(messages[0]).toContain('Benutzername oder Kennwort ist falsch');
    expect(messages[1]).toContain('SCHUELER_INDIVIDUALDATEN_AENDERN');
    expect(messages[2]).toContain('nicht erreichbar');
  });

  it('übersetzt 404 und 409', () => {
    expect(service.toMessage(err(404))).toContain('nicht gefunden');
    expect(service.toMessage(err(409))).toContain('Rahmenbedingung');
  });

  it('hängt die Begründung des Servers bei 400 an', () => {
    expect(service.toMessage(err(400, 'Attribut kaputt'))).toBe(
      'Die Anfrage an den SVWS-Server war fehlerhaft aufgebaut. — Der Server meldet: Attribut kaputt'
    );
  });

  it('hängt die Begründung bei 409 an', () => {
    expect(service.toMessage(err(409, 'Foto zu groß'))).toContain('Der Server meldet: Foto zu groß');
  });

  it.each([401, 403, 404, 418, 500, 502, 503])(
    'hängt bei Status %i niemals die Begründung an (Proxy-Seiten gehören nicht in die Oberfläche)',
    (status) => {
      expect(service.toMessage(err(status, '<html>Bad Gateway</html>'))).not.toContain('<html>');
    }
  );

  it('meldet 5xx mit eigenem Text und der Statusnummer', () => {
    expect(service.toMessage(err(500))).toBe(
      'Auf dem SVWS-Server ist ein unerwarteter Fehler aufgetreten (500).'
    );
    expect(service.toMessage(err(503))).toContain('(503)');
  });

  it('nennt bei sonstigen Status die Nummer', () => {
    expect(service.toMessage(err(418))).toBe('Der SVWS-Server meldet einen Fehler (418).');
  });

  it('meldet eine unerwartete Antwort bei 2xx (Guard/JSON-Fehler)', () => {
    expect(service.toMessage(err(200))).toContain('unerwartet geantwortet');
  });

  it('hängt bei lokalen Fehlern die Ursache an (z. B. Kamera verweigert)', () => {
    expect(service.toMessage(new Error('Permission denied'))).toBe(
      'Es ist ein unbekannter Fehler aufgetreten. (Permission denied)'
    );
  });

  it('liefert für Fehlerwerte ohne Meldung die allgemeine Meldung', () => {
    expect(service.toMessage(new Error(''))).toBe('Es ist ein unbekannter Fehler aufgetreten.');
    expect(service.toMessage('x')).toBe('Es ist ein unbekannter Fehler aufgetreten.');
  });
});
