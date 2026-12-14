import type { SVWS_OPERATIONS } from '../../src/shared/api/http/svws-operations';
import type { MockResponse } from './mock-request.types';
import type { MockLehrer, MockPerson, MockState } from './mock-state.types';

/** Fester Anmeldename, Kennwort und Schema des Mock — reine Fantasiewerte. */
export const MOCK_LOGIN = { username: 'admin', password: 'admin', schema: 'mockschule' } as const;

type Params = Readonly<Record<string, string>>;
type Handler = (state: MockState, params: Params, body: unknown) => MockResponse;

const ok = (json: unknown): MockResponse => ({ status: 200, json });
const keinInhalt: MockResponse = { status: 204 };
const nichtGefunden: MockResponse = { status: 404, text: 'Nicht gefunden.' };
const ungueltig = (text: string): MockResponse => ({ status: 400, text });

function findPerson<T extends MockPerson>(liste: readonly T[], id: unknown): T | undefined {
  return liste.find((eintrag) => String(eintrag.id) === String(id));
}

function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

function istFoto(wert: unknown): wert is string | null {
  return wert === null || typeof wert === 'string';
}

/** Die Stammdaten eines Lehrers in der Form des Servers (Geschlecht als Kennzahl). */
function lehrerStammdaten(person: MockLehrer): unknown {
  return {
    id: person.id,
    personalTyp: 'LEHRKRAFT',
    geschlecht: person.geschlecht,
    geburtsdatum: person.geburtsdatum,
    istSichtbar: true,
    foto: person.foto,
  };
}

/** Bündelabruf per `POST` mit ID-Liste; unbekannte IDs entfallen. */
function buendel<T extends MockPerson>(
  liste: readonly T[],
  body: unknown,
  zuStammdaten: (person: T) => unknown
): MockResponse {
  if (!Array.isArray(body)) {
    return ungueltig('Erwartet wird eine Liste von IDs.');
  }
  const gefunden = body
    .map((id) => findPerson(liste, id))
    .filter((person): person is T => person !== undefined);
  return ok(gefunden.map(zuStammdaten));
}

/** Schreibt das Foto einer Person; `erlaubt` nennt die zulässigen Attribute des Körpers. */
function schreibeFoto(
  person: MockPerson | undefined,
  body: unknown,
  erlaubt: readonly string[]
): MockResponse | null {
  if (person === undefined) {
    return nichtGefunden;
  }
  if (!istObjekt(body) || !istFoto(body['foto'])) {
    return ungueltig('Das Attribut foto fehlt oder ist kein Text.');
  }
  const fremd = Object.keys(body).filter((name) => !erlaubt.includes(name));
  if (fremd.length > 0) {
    return ungueltig(`Folgende Attribute werden für ein Patch nicht zugelassen: ${fremd.join(', ')}`);
  }
  person.foto = body['foto'];
  return null;
}

/** Ganz oder gar nicht: Ist ein Schüler unbekannt, wird nichts gespeichert. */
function schuelerSammelPatch(state: MockState, body: unknown): MockResponse {
  if (!Array.isArray(body) || !body.every((eintrag) => istObjekt(eintrag) && istFoto(eintrag['foto']))) {
    return ungueltig('Erwartet wird eine Liste mit id und foto.');
  }
  const eintraege = body as { id: number; foto: string | null }[];
  const ziele = eintraege.map((eintrag) => findPerson(state.schueler, eintrag.id));
  if (ziele.includes(undefined)) {
    return ungueltig('Mindestens ein Schüler existiert nicht; es wurde nichts gespeichert.');
  }
  eintraege.forEach((eintrag, index) => {
    (ziele[index] as MockPerson).foto = eintrag.foto;
  });
  return keinInhalt;
}

function auswahlliste(state: MockState, params: Params): MockResponse {
  if (!['1', '2'].includes(params['idAbschnitt'] ?? '')) {
    return nichtGefunden;
  }
  // Die Auswahlliste trägt kein Foto; sie enthält nur die Felder des Listeneintrags.
  const schueler = state.schueler.map((s) => ({
    id: s.id,
    nachname: s.nachname,
    vorname: s.vorname,
    geschlecht: s.geschlecht,
    geburtsdatum: s.geburtsdatum,
    idKlasse: s.idKlasse,
    idJahrgang: s.idJahrgang,
    jahrgang: s.jahrgang,
    status: s.status,
    kurse: s.kurse,
  }));
  const { klassen, kurse, jahrgaenge } = state.kataloge;
  return ok({ schueler, klassen, kurse, jahrgaenge });
}

function einwilligungen(
  tabelle: Readonly<Record<string, readonly unknown[]>>,
  id: string | undefined
): MockResponse {
  const liste = tabelle[id ?? ''];
  return liste === undefined ? nichtGefunden : ok(liste);
}

/**
 * Antworten je Operation. Der Typ erzwingt, dass **jede** Operation aus
 * `SVWS_OPERATIONS` beantwortet wird und keine fremde dazukommt.
 */
export const HANDLERS: Readonly<Record<keyof typeof SVWS_OPERATIONS, Handler>> = {
  schuelerAuswahlliste: (state, params) => auswahlliste(state, params),
  schuelerStammdaten: (state, params) => {
    const person = findPerson(state.schueler, params['idSchueler']);
    return person === undefined ? nichtGefunden : ok(person);
  },
  schuelerStammdatenMehrere: (state, _params, body) => buendel(state.schueler, body, (person) => person),
  schuelerStammdatenAendern: (state, params, body) =>
    schreibeFoto(findPerson(state.schueler, params['idSchueler']), body, ['id', 'foto']) ?? keinInhalt,
  schuelerStammdatenAendernMehrere: (state, _params, body) => schuelerSammelPatch(state, body),
  schuelerStatusKatalog: (state) => ok(state.kataloge.status),
  lehrerListe: (state) =>
    ok(
      state.lehrer.map(({ id, kuerzel, nachname, vorname }) => ({
        id,
        kuerzel,
        nachname,
        vorname,
        istAktiv: true,
      }))
    ),
  lehrerStammdaten: (state, params) => {
    const person = findPerson(state.lehrer, params['idLehrer']);
    return person === undefined ? nichtGefunden : ok(lehrerStammdaten(person));
  },
  lehrerStammdatenMehrere: (state, _params, body) => buendel(state.lehrer, body, lehrerStammdaten),
  // Wie der echte Server: nur `foto`, ein `id` im Körper wird abgelehnt; Antwort 200 ohne Rumpf.
  lehrerStammdatenAendern: (state, params, body) =>
    schreibeFoto(findPerson(state.lehrer, params['idLehrer']), body, ['foto']) ?? { status: 200 },
  schuleStammdaten: (state) => ok(state.schule),
  einwilligungsarten: (state) => ok(state.einwilligungen.arten),
  einwilligungenSchueler: (state, params) =>
    einwilligungen(state.einwilligungen.schueler, params['idSchueler']),
  einwilligungenLehrer: (state, params) => einwilligungen(state.einwilligungen.lehrer, params['idLehrer']),
  benutzerAngemeldet: (state) => ok(state.benutzer.benutzer),
  kompetenzen: (state) => ok(state.benutzer.kompetenzen),
  kompetenzgruppen: (state) => ok(state.benutzer.kompetenzgruppen),
};
