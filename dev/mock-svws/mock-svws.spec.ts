// @vitest-environment node
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SVWS_OPERATIONS } from '../../src/shared/api/http/svws-operations';
import { buildUrl } from '../../src/shared/api/http/build-url';
import { isBenutzerKompetenz } from '../../src/shared/api/types/benutzer-kompetenz.guard';
import { isBenutzerKompetenzGruppe } from '../../src/shared/api/types/benutzer-kompetenzgruppe.guard';
import { isBenutzerDaten } from '../../src/shared/api/types/benutzer-daten.guard';
import { isEinwilligungsart } from '../../src/shared/api/types/einwilligungsart.guard';
import { guards } from '../../src/shared/api/types/guards';
import { isLehrerEinwilligung } from '../../src/shared/api/types/lehrer-einwilligung.guard';
import { isLehrerListeEintrag } from '../../src/shared/api/types/lehrer-liste-eintrag.guard';
import { isLehrerStammdaten } from '../../src/shared/api/types/lehrer-stammdaten.guard';
import { isSchuelerEinwilligung } from '../../src/shared/api/types/schueler-einwilligung.guard';
import { isSchuelerListe } from '../../src/shared/api/types/schueler-liste.guard';
import { isSchuelerListeEintrag } from '../../src/shared/api/types/schueler-liste-eintrag.guard';
import { isSchuelerStammdaten } from '../../src/shared/api/types/schueler-stammdaten.guard';
import { isSchuelerStatus } from '../../src/shared/api/types/schueler-status.guard';
import { isSchuleStammdaten } from '../../src/shared/api/types/schule-stammdaten.guard';
import { handleMockRequest } from './handle-mock-request';
import { loadMockState } from './load-mock-state';
import { MOCK_MARKER, pruefeProduktionsBuild } from './pruefe-produktions-build.mjs';
import { mockSvws } from './mock-svws.plugin';

const MOCK_ORDNER = fileURLToPath(new URL('.', import.meta.url));
const PROJEKT_ORDNER = fileURLToPath(new URL('../..', import.meta.url));
const AUTH = `Basic ${Buffer.from('admin:admin').toString('base64')}`;

type Key = keyof typeof SVWS_OPERATIONS;

let state = loadMockState(MOCK_ORDNER);

function frage(key: Key, params: Record<string, string | number> = {}, body?: unknown, authorization = AUTH) {
  return handleMockRequest(state, {
    method: SVWS_OPERATIONS[key].method,
    path: buildUrl('http://mock', 'mockschule', SVWS_OPERATIONS[key].path, params).replace('http://mock', ''),
    authorization,
    body,
  });
}
function neuerZustand(): void {
  state = loadMockState(MOCK_ORDNER);
}

describe('Mock-SVWS: Antworten passen zu den Guards', () => {
  const liste = (guard: (wert: unknown) => boolean, antwort: { json?: unknown }): boolean =>
    Array.isArray(antwort.json) && antwort.json.length > 0 && antwort.json.every(guard);

  it('beantwortet jede der 17 Operationen', () => {
    expect(Object.keys(SVWS_OPERATIONS)).toHaveLength(17);
    const antworten: Record<Key, number> = {
      schuelerAuswahlliste: frage('schuelerAuswahlliste', { idAbschnitt: 2 }).status,
      schuelerStammdaten: frage('schuelerStammdaten', { idSchueler: 101 }).status,
      schuelerStammdatenMehrere: frage('schuelerStammdatenMehrere', {}, [101]).status,
      schuelerStammdatenAendern: frage(
        'schuelerStammdatenAendern',
        { idSchueler: 103 },
        { id: 103, foto: null }
      ).status,
      schuelerStammdatenAendernMehrere: frage('schuelerStammdatenAendernMehrere', {}, [
        { id: 103, foto: null },
      ]).status,
      schuelerStatusKatalog: frage('schuelerStatusKatalog').status,
      lehrerListe: frage('lehrerListe').status,
      lehrerStammdaten: frage('lehrerStammdaten', { idLehrer: 201 }).status,
      lehrerStammdatenMehrere: frage('lehrerStammdatenMehrere', {}, [201]).status,
      lehrerStammdatenAendern: frage('lehrerStammdatenAendern', { idLehrer: 203 }, { foto: null }).status,
      schuleStammdaten: frage('schuleStammdaten').status,
      einwilligungsarten: frage('einwilligungsarten').status,
      einwilligungenSchueler: frage('einwilligungenSchueler', { idSchueler: 101 }).status,
      einwilligungenLehrer: frage('einwilligungenLehrer', { idLehrer: 201 }).status,
      benutzerAngemeldet: frage('benutzerAngemeldet').status,
      kompetenzen: frage('kompetenzen').status,
      kompetenzgruppen: frage('kompetenzgruppen').status,
    };
    for (const status of Object.values(antworten)) {
      expect([200, 204]).toContain(status);
    }
  });

  it('liefert Schülerdaten in der Form der Guards', () => {
    const auswahl = frage('schuelerAuswahlliste', { idAbschnitt: 2 });
    expect(isSchuelerListe(auswahl.json)).toBe(true);
    const daten = auswahl.json as { schueler: unknown[]; klassen: unknown[] };
    expect(daten.schueler).toHaveLength(30);
    expect(daten.klassen).toHaveLength(3);
    expect(daten.schueler.every(isSchuelerListeEintrag)).toBe(true);
    expect(isSchuelerStammdaten(frage('schuelerStammdaten', { idSchueler: 101 }).json)).toBe(true);
    expect(liste(isSchuelerStammdaten, frage('schuelerStammdatenMehrere', {}, [101, 102]))).toBe(true);
    expect(liste(isSchuelerStatus, frage('schuelerStatusKatalog'))).toBe(true);
  });

  it('liefert Lehrerdaten in der Form der Guards', () => {
    const lehrer = frage('lehrerListe');
    expect(liste(isLehrerListeEintrag, lehrer)).toBe(true);
    expect(lehrer.json).toHaveLength(8);
    expect(isLehrerStammdaten(frage('lehrerStammdaten', { idLehrer: 201 }).json)).toBe(true);
    expect(liste(isLehrerStammdaten, frage('lehrerStammdatenMehrere', {}, [201, 202]))).toBe(true);
  });

  it('liefert Schule, Einwilligungen und Benutzer in der Form der Guards', () => {
    expect(isSchuleStammdaten(frage('schuleStammdaten').json)).toBe(true);
    expect(liste(isEinwilligungsart, frage('einwilligungsarten'))).toBe(true);
    expect(liste(isSchuelerEinwilligung, frage('einwilligungenSchueler', { idSchueler: 101 }))).toBe(true);
    expect(liste(isLehrerEinwilligung, frage('einwilligungenLehrer', { idLehrer: 201 }))).toBe(true);
    expect(isBenutzerDaten(frage('benutzerAngemeldet').json)).toBe(true);
    expect(guards.listOf(isBenutzerKompetenz)(frage('kompetenzen').json)).toHaveLength(5);
    expect(guards.listOf(isBenutzerKompetenzGruppe)(frage('kompetenzgruppen').json)).toHaveLength(3);
  });
});

describe('Mock-SVWS: Anmeldung und Schreiben', () => {
  it('verweigert falsche Zugangsdaten mit 401 und fremde Schemata mit 404', () => {
    neuerZustand();
    expect(frage('benutzerAngemeldet', {}, undefined, 'Basic ZnJlbWQ6ZnJlbWQ=').status).toBe(401);
    const fremd = handleMockRequest(state, {
      method: 'GET',
      path: '/db/anderes/benutzer/angemeldet/daten',
      authorization: AUTH,
      body: undefined,
    });
    expect(fremd.status).toBe(404);
  });

  it('speichert ein Schülerfoto nur im Speicher und löscht es wieder', () => {
    neuerZustand();
    expect(frage('schuelerStammdatenAendern', { idSchueler: 103 }, { id: 103, foto: 'QUJD' }).status).toBe(
      204
    );
    expect(frage('schuelerStammdaten', { idSchueler: 103 }).json).toMatchObject({ foto: 'QUJD' });
    frage('schuelerStammdatenAendernMehrere', {}, [{ id: 103, foto: null }]);
    expect(frage('schuelerStammdaten', { idSchueler: 103 }).json).toMatchObject({ foto: null });
  });

  it('speichert beim Sammel-PATCH ganz oder gar nicht', () => {
    neuerZustand();
    const antwort = frage('schuelerStammdatenAendernMehrere', {}, [
      { id: 103, foto: 'QUJD' },
      { id: 999, foto: 'QUJD' },
    ]);
    expect(antwort.status).toBe(400);
    expect(frage('schuelerStammdaten', { idSchueler: 103 }).json).toMatchObject({ foto: null });
  });

  it('lehnt beim Lehrer-PATCH ein id im Körper ab wie der echte Server', () => {
    neuerZustand();
    const abgelehnt = frage('lehrerStammdatenAendern', { idLehrer: 203 }, { id: 203, foto: 'QUJD' });
    expect(abgelehnt.status).toBe(400);
    expect(abgelehnt.text).toContain('nicht zugelassen: id');
    expect(frage('lehrerStammdatenAendern', { idLehrer: 203 }, { foto: 'QUJD' }).status).toBe(200);
  });
});

describe('Mock-SVWS: Zeichnungen', () => {
  const hashes = (ordner: string): string[] =>
    readdirSync(join(MOCK_ORDNER, ordner))
      .filter((name) => name.endsWith('.jpg'))
      .map((name) =>
        createHash('sha256')
          .update(readFileSync(join(MOCK_ORDNER, ordner, name)))
          .digest('hex')
      );

  it.each(['portraits', 'import-beispiel'])('zeigt in %s auf jedem Bild eine andere Zeichnung', (ordner) => {
    const alle = hashes(ordner);
    expect(alle.length).toBeGreaterThan(10);
    expect(new Set(alle).size).toBe(alle.length);
  });
});

describe('Mock-SVWS: Produktionssicherheit', () => {
  it('tut außerhalb des Modus mock nichts', () => {
    const plugin = mockSvws();
    const middlewares: unknown[] = [];
    const configureServer = plugin.configureServer as (server: unknown) => void;
    configureServer({
      config: { mode: 'development', root: PROJEKT_ORDNER, logger: { info: () => undefined } },
      middlewares: { use: (handler: unknown) => middlewares.push(handler) },
    });
    expect(middlewares).toHaveLength(0);
    expect(plugin.apply).toBe('serve');
  });

  it('sucht nach dem Ordnernamen und nach Fixture-Werten', () => {
    expect(MOCK_MARKER).toEqual(['mock-svws', 'mockschule', 'Fantasie-Gesamtschule', 'Demo Benutzer']);
  });

  it('ist im Produktions-Build nicht enthalten', async () => {
    expect(await pruefeProduktionsBuild(PROJEKT_ORDNER)).toEqual([]);
  }, 180_000);
});
