import { describe, it, expect } from 'vitest';
import { PhotoTileFactoryService } from './photo-tile-factory.service';
import type { PersonPhotoItem } from '../types/photo-import.types';

const factory = new PhotoTileFactoryService();
const file = (fileName: string): { fileName: string; blob: Blob } => ({
  fileName,
  blob: new Blob([fileName]),
});

describe('PhotoTileFactoryService', () => {
  it('baut eine unzugeordnete Import-Kachel', () => {
    expect(factory.importTile(file('Bea.Beurlaubt.jpg'), 'blob:v')).toEqual({
      id: 'Bea.Beurlaubt.jpg',
      fileName: 'Bea.Beurlaubt.jpg',
      fileNameWithoutExtension: 'Bea.Beurlaubt',
      previewUrl: 'blob:v',
      displayName: 'Bea.Beurlaubt.jpg',
      status: 'unassigned',
      assignedPersonId: null,
      isEdited: false,
    });
  });

  it('baut eine ihrer Person zugeordnete Bearbeiten-Kachel', () => {
    const tile = factory.personTile(
      file('student-7.jpg'),
      { id: 7, nachname: 'Kreativ', vorname: 'Kai' },
      'blob:v'
    );

    expect(tile).toMatchObject({ status: 'assigned', assignedPersonId: 7, displayName: 'Kreativ, Kai' });
    expect(tile.fileNameWithoutExtension).toBe('student-7');
  });

  it('sortiert nach Nachname, dann Vorname (deutsche Sortierung)', () => {
    const items: PersonPhotoItem[] = [
      { file: file('1.jpg'), student: { id: 1, nachname: 'Zünftig', vorname: 'Zoe' } },
      { file: file('2.jpg'), student: { id: 2, nachname: 'Äpfel', vorname: 'Bea' } },
      { file: file('3.jpg'), student: { id: 3, nachname: 'Äpfel', vorname: 'Ada' } },
    ];

    expect(factory.sortedByName(items).map((item) => item.student.id)).toEqual([3, 2, 1]);
    expect(items.map((item) => item.student.id)).toEqual([1, 2, 3]);
  });

  it('ordnet Serverfotos ihren Personen zu und übergeht Unbekannte', () => {
    const students = [{ id: 1, nachname: 'Beurlaubt', vorname: 'Bea' }];

    const items = factory.personItems(
      students,
      new Map([
        [9, 'QUFB'],
        [1, 'QUFB'],
      ])
    );

    expect(items).toHaveLength(1);
    expect(items[0]?.file.fileName).toBe('student-1.jpg');
    expect(items[0]?.file.blob.size).toBe(3);
    expect(items[0]?.student).toBe(students[0]);
  });
});
