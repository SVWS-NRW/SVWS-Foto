import { describe, it, expect } from 'vitest';
import { PhotoAssignmentService } from './photo-assignment.service';
import type { SchuelerListeEintrag } from '@/shared/types/domain.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

function student(overrides: Partial<SchuelerListeEintrag> = {}): SchuelerListeEintrag {
  return {
    id: 123,
    nachname: 'Mustermann',
    vorname: 'Max',
    geschlecht: 'd',
    geburtsdatum: '1995-03-12',
    idKlasse: 1,
    idJahrgang: 1,
    jahrgang: '05',
    status: 2,
    kurse: [],
    ...overrides,
  };
}

function tile(fileName: string): PhotoTileViewModel {
  const [name] = fileName.split('.');
  return {
    id: fileName,
    fileName,
    fileNameWithoutExtension: name ?? fileName,
    previewUrl: 'blob:x',
    displayName: fileName,
    status: 'unassigned',
    assignedPersonId: null,
    isEdited: false,
  };
}

const service = new PhotoAssignmentService();

describe('PhotoAssignmentService', () => {
  it('weist eine Kachel manuell zu', () => {
    const result = service.assignManually([tile('a.jpg')], 'a.jpg', student());

    expect(result[0]).toMatchObject({
      status: 'assigned',
      assignedPersonId: 123,
      displayName: 'Mustermann, Max',
    });
  });

  it('lässt andere Kacheln unverändert', () => {
    const result = service.assignManually([tile('a.jpg'), tile('b.jpg')], 'a.jpg', student());

    expect(result[1]?.status).toBe('unassigned');
  });

  it('hebt eine Zuweisung auf und stellt den Dateinamen wieder her', () => {
    const zugeordnet = service.assignManually([tile('a.jpg')], 'a.jpg', student());

    const result = service.unassign(zugeordnet, 'a.jpg');

    expect(result[0]).toMatchObject({ status: 'unassigned', assignedPersonId: null, displayName: 'a.jpg' });
  });

  it('ignoriert das Aufheben einer unbekannten Kachel', () => {
    const tiles = [tile('a.jpg')];

    expect(service.unassign(tiles, 'fremd.jpg')).toEqual(tiles);
  });

  it('erzwingt ein Foto pro Schüler: die bisherige Kachel wird gelöst', () => {
    const first = service.assignManually([tile('a.jpg'), tile('b.jpg')], 'a.jpg', student());

    const danach = service.assignManually(first, 'b.jpg', student());

    expect(danach.find((t) => t.id === 'a.jpg')).toMatchObject({
      status: 'unassigned',
      assignedPersonId: null,
    });
    expect(danach.find((t) => t.id === 'b.jpg')).toMatchObject({ status: 'assigned', assignedPersonId: 123 });
  });

  it('hebt mit unassignAll alle Zuordnungen auf', () => {
    const zugeordnet = service.assignManually(
      service.assignManually([tile('a.jpg'), tile('b.jpg')], 'a.jpg', student({ id: 1 })),
      'b.jpg',
      student({ id: 2 })
    );

    const result = service.unassignAll(zugeordnet);

    expect(result.every((t) => t.status === 'unassigned')).toBe(true);
    expect(result.map((t) => t.displayName)).toEqual(['a.jpg', 'b.jpg']);
  });
});
