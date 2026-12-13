import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import PersonListPanel from './PersonListPanel.vue';
import { useStudentListStore } from '@/stores/student-list.store';
import { schuelerEintrag } from '../testing/schueler-eintrag.fixture';

const HINWEIS = 'Bitte zuerst eingrenzen';

function render(): { wrapper: VueWrapper; store: ReturnType<typeof useStudentListStore> } {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useStudentListStore();
  store.students = [
    schuelerEintrag({ id: 1, nachname: 'Beurlaubt', vorname: 'Bea', status: 2 }),
    schuelerEintrag({ id: 2, nachname: 'Abgegangen', vorname: 'Abe', status: 3 }),
  ];
  store.setCatalogs({
    klassen: [],
    jahrgaenge: [],
    kurse: [],
    status: [
      { id: 2, kuerzel: 'Aktiv', text: 'Aktiv' },
      { id: 3, kuerzel: 'Abgang', text: 'Abgang' },
    ],
  });
  // Der Fotostatus beider gilt als bekannt — der Test fragt keinen Server.
  store.mergeFotoStatus([1, 2], new Set());
  const wrapper = mount(PersonListPanel, {
    props: { targetSize: 400 },
    global: {
      plugins: [pinia, PrimeVue, ToastService],
      stubs: { PhotoEditorDialog: true, PersonPhotoPreview: true, ConsentBadge: true },
    },
  });
  return { wrapper, store };
}

describe('PersonListPanel', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn(),
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('zeigt ohne Eingrenzung keine Zeilen, sondern den Hinweis', async () => {
    const { wrapper } = render();
    await flushPromises();

    expect(wrapper.text()).toContain(HINWEIS);
    expect(wrapper.text()).not.toContain('Beurlaubt');
    expect(wrapper.text()).toContain('0 Schüler:innen');
    wrapper.unmount();
  });

  it('zeigt mit "Alle Schüler" die aktiven Schüler und keinen Hinweis', async () => {
    const { wrapper, store } = render();
    await flushPromises();

    store.setFilter({ ...store.filter, showAll: true });
    await flushPromises();

    expect(wrapper.text()).not.toContain(HINWEIS);
    expect(wrapper.text()).toContain('Beurlaubt');
    expect(wrapper.text()).not.toContain('Abgegangen');
    expect(wrapper.text()).toContain('1 Schüler:innen');
    wrapper.unmount();
  });
});
