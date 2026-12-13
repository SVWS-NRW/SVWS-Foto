import { describe, it, expect } from 'vitest';
import { withSetup } from '@/shared/testing/with-setup';
import { useTeacherFilters } from './useTeacherFilters';
import { useTeacherListStore } from '@/stores/teacher-list.store';
import type { LehrerListeEintrag } from '@/shared/types/domain.types';

function lehrkraft(overrides: Partial<LehrerListeEintrag>): LehrerListeEintrag {
  return {
    id: 1,
    kuerzel: 'MUE',
    nachname: 'Mühlrad',
    vorname: 'Anna',
    geschlecht: 'w',
    geburtsdatum: null,
    personalTyp: 'LEHRER',
    istSichtbar: true,
    istAktiv: true,
    ...overrides,
  };
}

/** Baut Composable + Store innerhalb desselben (von withSetup erzeugten) Pinia. */
function setup() {
  return withSetup(() => {
    const store = useTeacherListStore();
    const filters = useTeacherFilters();
    return { store, filters };
  });
}

describe('useTeacherFilters', () => {
  it('zeigt den Bestand sofort — ohne Eingrenzung', async () => {
    // Der Gegensatz zum Schülermodus ist Absicht: Der Fotostatus des ganzen
    // Kollegiums steht nach einem Abruf fest, eine Sperre wäre Schikane.
    const { result, app } = setup();

    result.store.lehrer = [
      lehrkraft({ id: 1 }),
      lehrkraft({ id: 2, kuerzel: 'SCH', nachname: 'Seifenkiste' }),
    ];

    expect(result.filters.rows.value.map((zeile) => zeile.id)).toEqual([1, 2]);
    expect(result.filters.matchCount.value).toBe(2);
    app.unmount();
  });

  it('sortiert die Zeilen nach Nachname', () => {
    const { result, app } = setup();

    result.store.lehrer = [lehrkraft({ id: 1, nachname: 'Zebra' }), lehrkraft({ id: 2, nachname: 'Alt' })];

    expect(result.filters.rows.value.map((zeile) => zeile.nachname)).toEqual(['Alt', 'Zebra']);
    app.unmount();
  });

  it('setzt den Fotostatus in die Zeilen', () => {
    const { result, app } = setup();
    result.store.lehrer = [lehrkraft({ id: 1 })];
    result.store.personIdsWithPhoto = [1];

    expect(result.filters.rows.value[0]?.hasFoto).toBe(true);
    expect(result.filters.rows.value[0]?.merkmal).toBe('MUE');
    app.unmount();
  });

  it('schreibt Filteränderungen in den Store, damit beide Bereiche sie sehen', () => {
    const { result, app } = setup();

    result.filters.setFilter('personalTyp', 'SEKRETARIAT');

    expect(result.store.filter.personalTyp).toBe('SEKRETARIAT');
    app.unmount();
  });

  it('bietet die vorkommenden Personaltypen an', () => {
    const { result, app } = setup();

    result.store.lehrer = [lehrkraft({ id: 1 }), lehrkraft({ id: 2, personalTyp: 'SEKRETARIAT' })];

    expect(result.filters.availablePersonalTypen.value).toEqual(['LEHRER', 'SEKRETARIAT']);
    app.unmount();
  });

  it('setzt alle Filter auf die Vorgabe zurück', () => {
    const { result, app } = setup();
    result.filters.setFilter('sichtbarkeit', 'alle');
    result.filters.setFilter('suchtext', 'mue');

    result.filters.resetFilter();

    expect(result.store.filter.sichtbarkeit).toBe('aktiv');
    expect(result.store.filter.suchtext).toBe('');
    app.unmount();
  });
});
