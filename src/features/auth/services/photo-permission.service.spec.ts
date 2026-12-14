import { describe, it, expect } from 'vitest';
import { PhotoPermissionService } from './photo-permission.service';
import type { BenutzerKompetenz, BenutzerKompetenzGruppe } from '@/shared/api/benutzer-api.service';
import type { AngemeldeterBenutzer } from '@/shared/types/domain.types';

const gruppen: BenutzerKompetenzGruppe[] = [
  { id: 100, bezeichnung: 'Schüler Leistungsdaten' },
  { id: 110, bezeichnung: 'Schüler Individualdaten' },
  { id: 900, bezeichnung: 'Lehrerdaten' },
];
const kompetenzen: BenutzerKompetenz[] = [
  { id: 11, idGruppe: 100, bezeichnung: 'Ansehen' },
  { id: 12, idGruppe: 100, bezeichnung: 'Ändern' },
  { id: 21, idGruppe: 110, bezeichnung: 'Ansehen' },
  { id: 22, idGruppe: 110, bezeichnung: 'Ändern' },
  { id: 91, idGruppe: 900, bezeichnung: 'Ansehen' },
  { id: 92, idGruppe: 900, bezeichnung: 'Ändern' },
];

function benutzer(overrides: Partial<AngemeldeterBenutzer> = {}): AngemeldeterBenutzer {
  return { id: 1, anzeigename: 'Test', istAdmin: false, kompetenzen: [], ...overrides };
}

describe('PhotoPermissionService', () => {
  const service = new PhotoPermissionService();

  it('findet die Ändern-Kompetenz in der Individualdaten-Gruppe', () => {
    expect(service.findAendernId('schueler', kompetenzen, gruppen)).toBe(22);
  });

  it('findet die Ändern-Kompetenz in der Lehrerdaten-Gruppe', () => {
    expect(service.findAendernId('lehrer', kompetenzen, gruppen)).toBe(92);
  });

  it.each([['Bearbeiten'], ['Schreiben'], ['Ändern']])(
    'erkennt die schreibende Kompetenz auch als %s',
    (bezeichnung) => {
      // Der Katalogtext gehört zur Serverversion, nicht zum Datenvertrag -
      // ein zu enger Suchbegriff spräche dem Benutzer sein Recht ab.
      const katalog: BenutzerKompetenz[] = [
        { id: 21, idGruppe: 110, bezeichnung: 'Ansehen' },
        { id: 22, idGruppe: 110, bezeichnung },
      ];

      expect(service.findAendernId('schueler', katalog, gruppen)).toBe(22);
    }
  );

  it('verwechselt sie nicht mit der Ändern-Kompetenz einer anderen Gruppe', () => {
    const performanceOnly = kompetenzen.filter((entry) => entry.idGruppe === 100);

    expect(service.findAendernId('schueler', performanceOnly, gruppen)).toBeNull();
  });

  it('hält Schüler- und Lehrerrecht auseinander', () => {
    // Beide Gruppen führen eine Kompetenz "Ändern" - wer nur eine davon hat,
    // darf auch nur den einen Personenkreis bearbeiten.
    const teacherOnly = kompetenzen.filter((entry) => entry.idGruppe === 900);

    expect(service.findAendernId('schueler', teacherOnly, gruppen)).toBeNull();
    expect(service.findAendernId('lehrer', teacherOnly, gruppen)).toBe(92);
  });

  it('liefert null, wenn die Gruppe im Katalog fehlt', () => {
    expect(service.findAendernId('schueler', kompetenzen, [])).toBeNull();
    expect(service.findAendernId('lehrer', kompetenzen, [])).toBeNull();
  });

  it('liefert null, wenn die Gruppe existiert, die Kompetenz aber nicht', () => {
    const viewOnly = kompetenzen.filter((entry) => entry.bezeichnung === 'Ansehen');

    expect(service.findAendernId('schueler', viewOnly, gruppen)).toBeNull();
    expect(service.findAendernId('lehrer', viewOnly, gruppen)).toBeNull();
  });

  it('erlaubt Speichern, wenn der Benutzer die Kompetenz besitzt', () => {
    expect(service.canEditFotos(benutzer({ kompetenzen: [21, 22] }), 22)).toBe(true);
  });

  it('verweigert Speichern ohne die Kompetenz', () => {
    expect(service.canEditFotos(benutzer({ kompetenzen: [21] }), 22)).toBe(false);
  });

  it('erlaubt Administratoren immer, auch ohne auflösbare Kompetenz', () => {
    expect(service.canEditFotos(benutzer({ istAdmin: true }), null)).toBe(true);
  });

  it('verweigert konservativ, wenn die Kompetenz nicht auflösbar ist', () => {
    expect(service.canEditFotos(benutzer({ kompetenzen: [22] }), null)).toBe(false);
  });
});
