import { base64ToBlob } from '@/shared/utils/base64';
import type { PhotoFile } from '@/shared/types/photo-file.types';
import type { PersonPhotoItem, PersonPhotoRef } from '../types/photo-import.types';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

/**
 * Baut die Anzeige-Kacheln beider Arbeitsmodi aus Fotos und Vorschau-URLs.
 *
 * Kennt keine Objekt-URLs und keinen Zustand — die Vorschau-URL kommt fertig
 * herein ({@link PhotoTileCache}).
 */
export class PhotoTileFactoryService {
  /** Eine unzugeordnete Import-Kachel; angezeigt wird der Dateiname. */
  importTile(foto: PhotoFile, previewUrl: string): PhotoTileViewModel {
    return {
      ...this.base(foto, previewUrl),
      displayName: foto.fileName,
      status: 'unassigned',
      assignedPersonId: null,
    };
  }

  /**
   * Eine Bearbeiten-Kachel: von vornherein „ihrer“ Person zugeordnet (status
   * `assigned`), damit Editor und Sammel-Speichern ohne Sonderweg funktionieren.
   */
  personTile(file: PhotoFile, student: PersonPhotoRef, previewUrl: string): PhotoTileViewModel {
    return {
      ...this.base(file, previewUrl),
      displayName: `${student.nachname}, ${student.vorname}`,
      status: 'assigned',
      assignedPersonId: student.id,
    };
  }

  /**
   * Sortiert nach Nachname, dann Vorname — wie die Personenliste daneben. Die
   * Serverantwort kommt in beliebiger Reihenfolge; nebeneinanderliegende
   * Listen, die verschieden sortiert sind, kann niemand gegeneinander lesen.
   */
  sortedByName(items: readonly PersonPhotoItem[]): PersonPhotoItem[] {
    return [...items].sort(
      (a, b) =>
        a.student.nachname.localeCompare(b.student.nachname, 'de') ||
        a.student.vorname.localeCompare(b.student.vorname, 'de')
    );
  }

  /**
   * Ordnet die vom Server gelieferten Fotos ihren Personen zu. Fotos zu
   * unbekannten Kennungen fallen weg; die Reihenfolge folgt der Serverantwort.
   *
   * @param students - die angefragten Personen
   * @param fotos - Base64-Foto je Personen-Kennung
   */
  personItems(students: readonly PersonPhotoRef[], fotos: ReadonlyMap<number, string>): PersonPhotoItem[] {
    const byId = new Map(students.map((student) => [student.id, student]));
    const items: PersonPhotoItem[] = [];
    for (const [id, base64] of fotos) {
      const student = byId.get(id);
      if (student !== undefined) {
        items.push({ file: { fileName: `student-${id}.jpg`, blob: base64ToBlob(base64) }, student });
      }
    }
    return items;
  }

  private base(
    foto: PhotoFile,
    previewUrl: string
  ): Pick<PhotoTileViewModel, 'id' | 'fileName' | 'fileNameWithoutExtension' | 'previewUrl' | 'isEdited'> {
    return {
      id: foto.fileName,
      fileName: foto.fileName,
      fileNameWithoutExtension: foto.fileName.replace(/\.[^.]+$/, ''),
      previewUrl,
      isEdited: false,
    };
  }
}
