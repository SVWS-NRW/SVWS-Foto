import { describe, it, expect } from 'vitest';
import { ErrorPresentationService } from './error-presentation.service';

describe('ErrorPresentationService', () => {
  const service = new ErrorPresentationService();

  it('nimmt den ersten Satz als Kurzfassung und hält den Rest als Details bereit', () => {
    const message =
      'Der Server ist nicht erreichbar (https://localhost/db/svwsdb/benutzer/angemeldet/daten). ' +
      'Bitte Adresse samt Port und die Netzverbindung prüfen. (Failed to fetch)';

    expect(service.split(message)).toEqual({
      headline: 'Der Server ist nicht erreichbar.',
      details: message,
    });
  });

  it('lässt Klammerzusätze aus der Kurzfassung heraus', () => {
    const message =
      'Diesem Benutzer fehlt die Kompetenz „Schüler-Individualdaten ändern“ ' +
      '(SCHUELER_INDIVIDUALDATEN_AENDERN). Ohne dieses Recht lassen sich keine Fotos speichern.';

    expect(service.split(message).headline).toBe(
      'Diesem Benutzer fehlt die Kompetenz „Schüler-Individualdaten ändern“.'
    );
  });

  it('meldet keine Details, wenn die Meldung nur aus einem Satz besteht', () => {
    expect(service.split('Bitte füllen Sie die markierten Felder aus.')).toEqual({
      headline: 'Bitte füllen Sie die markierten Felder aus.',
      details: null,
    });
  });

  it('kommt mit einer Meldung ohne Satzzeichen zurecht', () => {
    expect(service.split('Anmeldung fehlgeschlagen')).toEqual({
      headline: 'Anmeldung fehlgeschlagen',
      details: null,
    });
  });

  it('verwechselt Punkte in einer Adresse nicht mit dem Satzende', () => {
    const message = 'Der Server svws.schule.nrw antwortet nicht. Bitte später erneut versuchen.';

    expect(service.split(message).headline).toBe('Der Server svws.schule.nrw antwortet nicht.');
  });

  it('behandelt eine Meldung, die nur aus einem Klammerzusatz besteht, als Kurzfassung', () => {
    expect(service.split('(Failed to fetch)')).toEqual({
      headline: '(Failed to fetch)',
      details: null,
    });
  });

  it('entfernt umgebenden Leerraum', () => {
    expect(service.split('  Anmeldung fehlgeschlagen.  ').headline).toBe('Anmeldung fehlgeschlagen.');
  });
});
