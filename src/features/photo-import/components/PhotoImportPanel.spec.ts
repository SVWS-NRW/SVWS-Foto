import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import ConfirmationService from 'primevue/confirmationservice';
import PhotoImportPanel from './PhotoImportPanel.vue';

function render(): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  return mount(PhotoImportPanel, {
    props: { targetSize: 400 },
    global: {
      plugins: [pinia, PrimeVue, ToastService, ConfirmationService],
      // Webcam und Dialoge brauchen Kamera bzw. Canvas — hier geht es nur um das Zusammenspiel.
      stubs: {
        WebcamCapturePanel: true,
        PhotoEditorDialog: true,
        PhotoBatchDialog: true,
        BatchResizeDialog: true,
      },
    },
  });
}

describe('PhotoImportPanel', () => {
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

  it('zeigt Werkzeugleiste und leeres Kachelraster im Import-Modus', () => {
    const wrapper = render();

    expect(wrapper.text()).toContain('Ordner…');
    expect(wrapper.text()).toContain('Noch keine Fotos eingelesen.');
    wrapper.unmount();
  });

  it('wechselt in den Bearbeiten-Modus und nennt die Personen mit Foto', async () => {
    const wrapper = render();

    await wrapper
      .findAll('[role="radio"], button')
      .find((el) => el.text() === 'Bearbeiten')
      ?.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('Fotos laden');
    expect(wrapper.text()).toContain('der aktuellen Liste haben ein Foto');
    wrapper.unmount();
  });
});
