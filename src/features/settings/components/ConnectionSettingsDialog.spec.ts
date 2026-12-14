import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ref } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import ConnectionSettingsDialog from './ConnectionSettingsDialog.vue';
import type { StoredConnection } from '../types/connection.types';

const gespeichert: StoredConnection = {
  baseUrl: 'https://svws.test',
  schema: 'gymabc',
  username: 'lehrer',
  password: 'geheim',
  rememberPassword: true,
  targetSize: 400,
  trustSelfSigned: true,
  einwilligungsart: 'auto',
};

const settingsMock = vi.hoisted(() => ({
  settings: { value: {} as Record<string, unknown> },
  isDesktop: true,
  canRememberPassword: { value: true },
  load: vi.fn(),
  save: vi.fn(),
}));

vi.mock('../composables/useConnectionSettings', () => ({
  useConnectionSettings: () => ({
    ...settingsMock,
    canRememberPassword: ref(settingsMock.canRememberPassword.value),
  }),
}));

const artenMock = vi.hoisted(() => ({ getEinwilligungsarten: vi.fn() }));

vi.mock('@/shared/api/einwilligungen-api.service', () => ({
  EinwilligungenApiService: class {
    getEinwilligungsarten = artenMock.getEinwilligungsarten;
  },
}));

let offen: ReturnType<typeof mount> | null = null;

/** Öffnet den Dialog und wartet, bis Laden und Katalogabruf durch sind. */
async function openDialog() {
  const wrapper = mount(ConnectionSettingsDialog, {
    props: { visible: false },
    global: { plugins: [PrimeVue] },
  });
  offen = wrapper;
  await wrapper.setProps({ visible: true });
  await flushPromises();
  return wrapper;
}

/** Die Schaltfläche „Speichern“ im Fußbereich des Dialogs. */
function saveButton(): HTMLElement {
  const treffer = [...document.querySelectorAll('button')].find((button) =>
    button.textContent?.includes('Speichern')
  );
  if (treffer === undefined) {
    throw new Error('Die Schaltfläche "Speichern" wurde nicht gefunden.');
  }
  return treffer;
}

describe('ConnectionSettingsDialog', () => {
  beforeEach(() => {
    // PrimeVue-Overlays fragen `matchMedia` ab; jsdom kennt es nicht.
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
    settingsMock.settings.value = { ...gespeichert };
    settingsMock.isDesktop = true;
    settingsMock.canRememberPassword.value = true;
    settingsMock.load.mockResolvedValue(undefined);
    settingsMock.save.mockResolvedValue(undefined);
    artenMock.getEinwilligungsarten.mockResolvedValue([
      { id: 3, bezeichnung: 'Recht am Bild', schluessel: 'RAB' },
    ]);
  });
  afterEach(() => {
    offen?.unmount();
    offen = null;
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('lädt die gespeicherten Werte beim Öffnen', async () => {
    await openDialog();

    expect(settingsMock.load).toHaveBeenCalled();
    expect(document.body.textContent).toContain('Einstellungen');
  });

  it('speichert beim Klick auf „Speichern“', async () => {
    const wrapper = await openDialog();

    saveButton().click();
    await flushPromises();

    expect(settingsMock.save).toHaveBeenCalledTimes(1);
    expect(settingsMock.save.mock.calls[0]?.[0]).toMatchObject({
      baseUrl: 'https://svws.test',
      schema: 'gymabc',
      username: 'lehrer',
      targetSize: 400,
    });
    expect(wrapper.emitted('saved')).toBeTruthy();
    expect(wrapper.emitted('update:visible')?.at(-1)).toEqual([false]);
  });

  it('speichert auch, wenn die Einwilligungsarten nicht geladen werden konnten', async () => {
    artenMock.getEinwilligungsarten.mockRejectedValue(new Error('nicht angemeldet'));
    const wrapper = await openDialog();

    saveButton().click();
    await flushPromises();

    expect(settingsMock.save).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:visible')?.at(-1)).toEqual([false]);
  });

  it('behält die gespeicherte Verbindung, wenn das Laden fehlschlägt', async () => {
    settingsMock.load.mockRejectedValue(new Error('Store kaputt'));
    await openDialog();

    saveButton().click();
    await flushPromises();

    expect(settingsMock.save).toHaveBeenCalledTimes(1);
  });

  it('meldet einen Fehlschlag beim Speichern, statt den Dialog stumm zu schließen', async () => {
    settingsMock.save.mockRejectedValue(new Error('Store nicht schreibbar'));
    const wrapper = await openDialog();

    saveButton().click();
    await flushPromises();

    expect(wrapper.emitted('update:visible')?.at(-1)).not.toEqual([false]);
    expect(document.body.textContent).toContain('konnten nicht gespeichert werden');
  });

  describe('„Kennwort merken“', () => {
    const checkbox = () => document.querySelector<HTMLInputElement>('#kennwort-merken');
    const hinweis = () => document.querySelector('[data-testid="kennwort-merken-hinweis"]');

    it('ist am Desktop mit sicherem Speicher bedienbar und ohne Hinweis', async () => {
      await openDialog();

      expect(checkbox()?.disabled).toBe(false);
      expect(hinweis()).toBeNull();
    });

    it('ist am Desktop ohne sicheren Speicher gesperrt und nennt den Grund', async () => {
      settingsMock.canRememberPassword.value = false;

      await openDialog();

      expect(checkbox()?.disabled).toBe(true);
      expect(hinweis()?.textContent).toContain('kein sicherer Schlüsselspeicher');
    });

    it('zeigt ohne sicheren Speicher kein Häkchen und speichert nie „merken“', async () => {
      settingsMock.canRememberPassword.value = false;
      await openDialog();

      expect(checkbox()?.checked).toBe(false);
      saveButton().click();
      await flushPromises();

      expect(settingsMock.save.mock.calls[0]?.[0]).toMatchObject({ rememberPassword: false, password: null });
    });

    it('fehlt im Browser ganz', async () => {
      settingsMock.isDesktop = false;
      settingsMock.canRememberPassword.value = false;

      await openDialog();

      expect(checkbox()).toBeNull();
      expect(hinweis()).toBeNull();
    });
  });
});
