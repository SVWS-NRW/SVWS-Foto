import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MockLehrer, MockSchueler, MockState } from './mock-state.types';

/** Zuordnung Personen-ID -> Dateiname des gezeichneten Porträts. */
type FotoZuordnung = Readonly<{ schueler: Record<string, string>; lehrer: Record<string, string> }>;

function readJson<T>(root: string, name: string): T {
  return JSON.parse(readFileSync(join(root, 'fixtures', name), 'utf8')) as T;
}

function readFoto(root: string, datei: string | undefined): string | null {
  return datei === undefined ? null : readFileSync(join(root, 'portraits', datei)).toString('base64');
}

/**
 * Lädt die Fixtures und Porträts aus dem Mock-Ordner in einen frischen Zustand.
 *
 * @param root - Ordner `dev/mock-svws`
 */
export function loadMockState(root: string): MockState {
  const fotos = readJson<FotoZuordnung>(root, 'fotos.json');
  const schueler = readJson<Omit<MockSchueler, 'foto'>[]>(root, 'schueler.json').map((eintrag) => ({
    ...eintrag,
    foto: readFoto(root, fotos.schueler[String(eintrag.id)]),
  }));
  const lehrer = readJson<Omit<MockLehrer, 'foto'>[]>(root, 'lehrer.json').map((eintrag) => ({
    ...eintrag,
    foto: readFoto(root, fotos.lehrer[String(eintrag.id)]),
  }));
  return {
    schueler,
    lehrer,
    kataloge: readJson(root, 'kataloge.json'),
    einwilligungen: readJson(root, 'einwilligungen.json'),
    benutzer: readJson(root, 'benutzer.json'),
    schule: readJson(root, 'schule.json'),
  };
}
