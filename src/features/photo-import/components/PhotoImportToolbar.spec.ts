import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import PrimeVue from 'primevue/config';
import PhotoImportToolbar from './PhotoImportToolbar.vue';

type Props = InstanceType<typeof PhotoImportToolbar>['$props'];

const basis = {
  workflowMode: 'import',
  mode: 'manual',
  isEdit: false,
  isWebcam: false,
  isBusy: false,
  hasFolder: false,
  editedCount: 0,
  pendingEditCount: 0,
  listWithFoto: 0,
} as const;

function render(props: Partial<Props> = {}): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  return mount(PhotoImportToolbar, { props: { ...basis, ...props }, global: { plugins: [pinia, PrimeVue] } });
}

function labels(wrapper: VueWrapper): string[] {
  return wrapper.findAll('button').map((button) => button.text().trim());
}

describe('PhotoImportToolbar', () => {
  beforeEach(() => {
    // PrimeVue-Overlays (Auswahl des Untermodus) fragen `matchMedia` ab; jsdom kennt es nicht.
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

  it('zeigt im Import-Modus Ordner und Werkzeuge in der gewohnten Reihenfolge', () => {
    const texte = labels(render());

    const werkzeuge = ['Ordner…', 'Alle aufheben', 'Auto-Bearbeitung', 'Verkleinern', 'Zurücksetzen'];
    expect(texte.filter((text) => werkzeuge.includes(text))).toEqual(werkzeuge);
    expect(texte).not.toContain('Fotos laden');
  });

  it('zeigt im Bearbeiten-Modus Laden und Entkoppeln statt Ordner und Verkleinern', () => {
    const texte = labels(render({ workflowMode: 'edit', isEdit: true, listWithFoto: 2 }));

    expect(texte).toEqual(expect.arrayContaining(['Fotos laden', 'Auto-Bearbeitung', 'Alle entkoppeln']));
    expect(texte).not.toContain('Ordner…');
    expect(texte).not.toContain('Verkleinern');
  });

  it('blendet in der Webcam-Ansicht die Werkzeuge aus', () => {
    const texte = labels(render({ mode: 'webcam', isWebcam: true }));

    expect(texte).not.toContain('Ordner…');
    expect(texte).not.toContain('Zurücksetzen');
  });

  it('meldet den Klick auf eine Werkzeug-Schaltfläche', async () => {
    const wrapper = render();

    await wrapper
      .findAll('button')
      .find((button) => button.text().includes('Ordner'))
      ?.trigger('click');
    await wrapper
      .findAll('button')
      .find((button) => button.text().includes('Verkleinern'))
      ?.trigger('click');

    expect(wrapper.emitted('open-folder')).toHaveLength(1);
    expect(wrapper.emitted('open-resize')).toHaveLength(1);
  });

  it('sperrt Werkzeuge ohne geladene Fotos', () => {
    const wrapper = render();
    const auto = wrapper.findAll('button').find((button) => button.text().includes('Auto-Bearbeitung'));

    expect(auto?.attributes('disabled')).toBeDefined();
  });
});
