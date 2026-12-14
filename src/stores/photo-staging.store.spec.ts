import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePhotoStagingStore } from './photo-staging.store';
import { useStudentListStore } from './student-list.store';
import { useTeacherListStore } from './teacher-list.store';
import { usePersonModeStore } from './person-mode.store';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';
import type { SchuelerListeEintrag } from '@/shared/types/domain.types';

function tile(id: string, assignedPersonId: number | null = null): PhotoTileViewModel {
  return {
    id,
    fileName: id,
    fileNameWithoutExtension: id.replace(/\.jpg$/, ''),
    previewUrl: 'blob:x',
    displayName: id,
    status: assignedPersonId === null ? 'unassigned' : 'assigned',
    assignedPersonId,
    isEdited: false,
  };
}

function student(id: number): SchuelerListeEintrag {
  return {
    id,
    nachname: `N${id}`,
    vorname: `V${id}`,
    geschlecht: 'd',
    geburtsdatum: null,
    idKlasse: 1,
    idJahrgang: 1,
    jahrgang: '05',
    status: 2,
    kurse: [],
  };
}

describe('usePhotoStagingStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useStudentListStore().students = [student(1), student(2)];
  });

  it('ordnet über die Schüler-ID zu und meldet assignedPersonIds', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), tile('b.jpg')]);

    store.assign('a.jpg', 1);

    expect(store.tiles.find((t) => t.id === 'a.jpg')?.assignedPersonId).toBe(1);
    expect([...store.assignedPersonIds]).toEqual([1]);
    expect(store.assignedCount).toBe(1);
    expect(store.unassignedCount).toBe(1);
  });

  it('erzwingt ein Foto pro Schüler', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), tile('b.jpg')]);
    store.assign('a.jpg', 1);

    store.assign('b.jpg', 1);

    expect(store.tileForPerson(1)?.id).toBe('b.jpg');
    expect(store.tiles.find((t) => t.id === 'a.jpg')?.status).toBe('unassigned');
    expect(store.assignedCount).toBe(1);
  });

  it('ignoriert eine Zuordnung zu einer unbekannten Schüler-ID', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg')]);

    store.assign('a.jpg', 999);

    expect(store.assignedCount).toBe(0);
  });

  it('hebt mit clearSelection Kachel- und Schülerauswahl auf', () => {
    const store = usePhotoStagingStore();
    store.selectTile('a.jpg');
    store.selectPerson(2);

    store.clearSelection();

    expect(store.selectedTileId).toBeNull();
    expect(store.selectedPersonId).toBeNull();
  });

  it('hebt die Zuordnung eines Schülers über die Zeile auf', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg')]);
    store.assign('a.jpg', 1);

    store.unassignPerson(1);

    expect(store.assignedCount).toBe(0);
  });

  it('hebt alle Zuordnungen auf', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), tile('b.jpg')]);
    store.assign('a.jpg', 1);
    store.assign('b.jpg', 2);

    store.unassignAll();

    expect(store.assignedCount).toBe(0);
    expect(store.tiles.every((t) => t.displayName === t.fileName)).toBe(true);
  });

  it('verwirft die Kachelauswahl beim Laden neuer Kacheln', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg')]);
    store.selectTile('a.jpg');

    store.setTiles([tile('b.jpg')]);

    expect(store.selectedTileId).toBeNull();
  });

  it('wählt per Shift-Klick den zusammenhängenden Bereich vom Anker', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), tile('b.jpg'), tile('c.jpg'), tile('d.jpg')]);
    store.selectTile('b.jpg');

    store.extendSelectionTo('d.jpg');

    expect(store.selectedTileIds).toEqual(['b.jpg', 'c.jpg', 'd.jpg']);
    expect(store.hasMultiSelection).toBe(true);
    expect(store.selectedTileCount).toBe(3);
  });

  it('schaltet einzelne Kacheln per Strg-Klick an und aus', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), tile('b.jpg'), tile('c.jpg')]);
    store.selectTile('a.jpg');

    store.toggleTileSelection('c.jpg');
    expect(store.selectedTileIds).toEqual(['a.jpg', 'c.jpg']);

    store.toggleTileSelection('a.jpg');
    expect(store.selectedTileIds).toEqual(['c.jpg']);
  });

  it('liefert selectedTileId nur bei genau einer Auswahl (sonst null)', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), tile('b.jpg')]);

    store.selectTile('a.jpg');
    expect(store.selectedTileId).toBe('a.jpg');

    store.toggleTileSelection('b.jpg');
    expect(store.hasMultiSelection).toBe(true);
    expect(store.selectedTileId).toBeNull();
  });
  it('merkt sich beim Klick das Ziel, zu dem die Gegenseite scrollen soll', () => {
    const store = usePhotoStagingStore();

    store.focusLink(7, 'row');

    expect(store.focusPersonId).toBe(7);
    expect(store.focusOrigin).toBe('row');
    expect(store.pulsePersonId).toBe(7);
  });

  it('scrollt auch im Bearbeiten-Modus mit, pulsiert dort aber nicht', () => {
    // Früher stieg die Aktion im Bearbeiten-Modus sofort aus - damit sprang
    // keine der beiden Listen mehr zur Gegenseite.
    const store = usePhotoStagingStore();
    store.setEditMode(true);

    store.focusLink(7, 'row');

    expect(store.focusPersonId).toBe(7);
    expect(store.pulsePersonId).toBeNull();
  });

  it('zählt jeden Klick, damit auch dieselbe Zeile erneut anspringt', () => {
    const store = usePhotoStagingStore();

    store.focusLink(7, 'row');
    const erster = store.focusTick;
    store.focusLink(7, 'row');

    expect(store.focusTick).toBe(erster + 1);
  });
});

describe('usePhotoStagingStore im Lehrermodus', () => {
  it('löst die Kennung über die Lehrerliste auf', () => {
    // Ohne die Weiche griffe die Zuordnung weiter in die Schülerliste - eine
    // Lehrkraft wäre dort unbekannt, und die Kachel bliebe unzugeordnet.
    const store = usePhotoStagingStore();
    usePersonModeStore().setModus('lehrer');
    useTeacherListStore().lehrer = [
      {
        id: 42,
        kuerzel: 'MUE',
        nachname: 'Mühlrad',
        vorname: 'Anna',
        geschlecht: 'w',
        geburtsdatum: null,
        personalTyp: 'LEHRER',
        istSichtbar: true,
        istAktiv: true,
      },
    ];
    store.setTiles([tile('a.jpg')]);

    store.assign('a.jpg', 42);

    expect(store.tileForPerson(42)?.id).toBe('a.jpg');
    expect(store.tiles[0]?.displayName).toBe('Mühlrad, Anna');
  });
});

describe('usePhotoStagingStore — nur bearbeitete zeigen', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  // Nach einem Stapellauf über 84 Fotos ist das Suchen der orangenen Marken
  // Handarbeit. Der Schalter blendet alles Übrige aus.
  it('zeigt vorgabegemäß alle Kacheln', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), { ...tile('b.jpg'), isEdited: true }]);

    expect(store.visibleTiles.map((entry) => entry.id)).toEqual(['a.jpg', 'b.jpg']);
  });

  it('zeigt eingeschaltet nur die bearbeiteten Kacheln', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), { ...tile('b.jpg'), isEdited: true }]);

    store.setShowEditedOnly(true);

    expect(store.visibleTiles.map((entry) => entry.id)).toEqual(['b.jpg']);
  });

  // Die Zähler im Kopf beziehen sich auf den GANZEN Bestand, nicht auf die
  // Anzeige - sonst fällt die Zahl beim Einschalten des Schalters in sich
  // zusammen und niemand weiß mehr, wie viele Fotos geladen sind.
  it('lässt den Bestand unberührt', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), { ...tile('b.jpg'), isEdited: true }]);

    store.setShowEditedOnly(true);

    expect(store.tiles).toHaveLength(2);
  });

  // Sackgasse: Filter an, letzte Bearbeitung zurückgesetzt -> Raster leer und
  // der Schalter (mangels bearbeiteter Fotos) deaktiviert. Ohne diese Regel
  // käme man da nicht mehr heraus.
  it('schaltet sich ab, wenn die letzte Bearbeitung zurückgenommen wird', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg'), { ...tile('b.jpg'), isEdited: true }]);
    store.setShowEditedOnly(true);

    store.updateTilePreview('b.jpg', 'blob:neu', false);

    expect(store.showEditedOnly).toBe(false);
    expect(store.visibleTiles).toHaveLength(2);
  });

  it('bleibt an, solange noch eine Bearbeitung übrig ist', () => {
    const store = usePhotoStagingStore();
    store.setTiles([
      { ...tile('a.jpg'), isEdited: true },
      { ...tile('b.jpg'), isEdited: true },
    ]);
    store.setShowEditedOnly(true);

    store.updateTilePreview('b.jpg', 'blob:neu', false);

    expect(store.showEditedOnly).toBe(true);
    expect(store.visibleTiles.map((entry) => entry.id)).toEqual(['a.jpg']);
  });

  it('hält den Schalter nicht über neu geladene Kacheln hinweg fest', () => {
    // Ein neuer Ordner hat noch keine Bearbeitungen; bliebe der Filter an,
    // wäre die Kachelansicht ohne ersichtlichen Grund leer.
    const store = usePhotoStagingStore();
    store.setShowEditedOnly(true);

    store.setTiles([tile('a.jpg')]);

    expect(store.showEditedOnly).toBe(false);
    expect(store.visibleTiles).toHaveLength(1);
  });
});

describe('usePhotoStagingStore.removeTiles', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  // Nach dem Schreiben in die Datenbank soll rechts nur das Offene stehen
  // bleiben - sonst muss man die erledigten Fotos von Hand auseinanderhalten.
  it('entfernt die übergebenen Kacheln und lässt die übrigen stehen', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg', 1), tile('b.jpg'), tile('c.jpg', 3)]);

    store.removeTiles(['a.jpg', 'c.jpg']);

    expect(store.tiles.map((entry) => entry.id)).toEqual(['b.jpg']);
  });

  it('räumt die Auswahl mit auf', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg', 1), tile('b.jpg')]);
    store.selectTile('a.jpg');

    store.removeTiles(['a.jpg']);

    expect(store.selectedTileIds).toEqual([]);
    expect(store.selectionAnchorId).toBeNull();
  });

  it('behält eine Auswahl, die nicht entfernt wurde', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg', 1), tile('b.jpg')]);
    store.selectTile('b.jpg');

    store.removeTiles(['a.jpg']);

    expect(store.selectedTileIds).toEqual(['b.jpg']);
  });
});

describe('usePhotoStagingStore.keepOnlyVisibleSelection', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  // Nach einem Filterwechsel ist die markierte Person oft nicht mehr in der
  // Liste. Blieb die Markierung stehen, zeigte der Kopf weiter "gespeichertes
  // Foto" einer Person, die gar nicht mehr sichtbar ist.
  it('hebt die Markierung auf, wenn die Person nicht mehr sichtbar ist', () => {
    const store = usePhotoStagingStore();
    store.selectPerson(7);

    store.keepOnlyVisibleSelection([1, 2, 3]);

    expect(store.selectedPersonId).toBeNull();
  });

  it('lässt eine weiterhin sichtbare Markierung stehen', () => {
    const store = usePhotoStagingStore();
    store.selectPerson(2);

    store.keepOnlyVisibleSelection([1, 2, 3]);

    expect(store.selectedPersonId).toBe(2);
  });

  it('räumt auch das Sprungziel der Gegenliste auf', () => {
    // Sonst springt die Kachelansicht noch zu einer Zeile, die es nicht gibt.
    const store = usePhotoStagingStore();
    store.selectPerson(7);
    store.focusLink(7, 'row');

    store.keepOnlyVisibleSelection([1]);

    expect(store.focusPersonId).toBeNull();
  });

  it('tut nichts, solange gar nichts markiert ist', () => {
    const store = usePhotoStagingStore();

    store.keepOnlyVisibleSelection([]);

    expect(store.selectedPersonId).toBeNull();
  });
});

describe('usePhotoStagingStore — Liste aus den geladenen Fotos', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('merkt sich, wen die geladenen Fotos meinen', () => {
    const store = usePhotoStagingStore();

    store.setCandidateIds([7, 9]);

    expect(store.candidateIds).toEqual([7, 9]);
  });

  // Ohne Kandidaten wäre die Liste leer und der Schalter eine Falle.
  it('schaltet sich ab, sobald es keine Kandidaten mehr gibt', () => {
    const store = usePhotoStagingStore();
    store.setCandidateIds([7]);
    store.setListFromPhotos(true);

    store.setCandidateIds([]);

    expect(store.isListFromPhotos).toBe(false);
  });

  it('bleibt an, solange Kandidaten da sind', () => {
    const store = usePhotoStagingStore();
    store.setCandidateIds([7]);
    store.setListFromPhotos(true);

    store.setCandidateIds([7, 9]);

    expect(store.isListFromPhotos).toBe(true);
  });

  it('fällt mit den Kacheln zurück', () => {
    const store = usePhotoStagingStore();
    store.setCandidateIds([7]);
    store.setListFromPhotos(true);

    store.setTiles([]);

    expect(store.candidateIds).toEqual([]);
    expect(store.isListFromPhotos).toBe(false);
  });
});

describe('usePhotoStagingStore.reset', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('leert den Bestand und bricht den laufenden Puls ab', () => {
    const store = usePhotoStagingStore();
    store.setTiles([tile('a.jpg', 7)]);
    store.focusLink(7, 'row');

    store.reset();

    expect(store.tiles).toEqual([]);
    expect(store.pulsePersonId).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
