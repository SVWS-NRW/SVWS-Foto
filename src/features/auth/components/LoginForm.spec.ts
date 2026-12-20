import { describe, it, expect, vi, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import LoginForm from './LoginForm.vue';
import type { LoginCredentials } from '@/shared/types/login.types';

const initial: LoginCredentials = {
  baseUrl: 'https://svws.test',
  schema: 'gymabc',
  username: 'lehrer',
  password: '',
  trustSelfSigned: false,
};

function mountForm(props: Partial<InstanceType<typeof LoginForm>['$props']> = {}) {
  return mount(LoginForm, {
    props: { isLoading: false, error: null, invalidFields: [], initial, ...props },
    global: { plugins: [PrimeVue] },
  });
}

describe('LoginForm', () => {
  it('übernimmt die Vorbelegung in die Felder', () => {
    const wrapper = mountForm();

    expect((wrapper.get('input[type="text"]').element as HTMLInputElement).value).toBe('https://svws.test');
  });

  it('emittiert beim Absenden die eingegebenen Zugangsdaten', async () => {
    const wrapper = mountForm();

    await wrapper.get('form').trigger('submit');

    const payload = wrapper.emitted('submit')?.[0]?.[0] as LoginCredentials;
    expect(payload).toMatchObject({ baseUrl: 'https://svws.test', schema: 'gymabc', username: 'lehrer' });
  });

  it('zeigt die Kurzfassung einer Fehlermeldung an', () => {
    const wrapper = mountForm({ error: { headline: 'Anmeldung fehlgeschlagen.', details: null } });

    expect(wrapper.text()).toContain('Anmeldung fehlgeschlagen.');
  });

  describe('Schemaauswahl', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    async function mountWithList(names: unknown, schema: string) {
      vi.useFakeTimers();
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => ({ ok: true, json: async () => names }) as Response)
      );
      const wrapper = mountForm({ initial: { ...initial, schema } });
      await vi.advanceTimersByTimeAsync(700);
      await flushPromises();
      return wrapper;
    }

    it('zeigt ohne Liste nur das Textfeld', async () => {
      const wrapper = await mountWithList([], 'gymabc');

      expect(wrapper.find('select').exists()).toBe(false);
      expect(wrapper.findAll('input[type="text"]')).toHaveLength(3);
    });

    it('zeigt bei vorhandener Liste ein Select mit vorgewähltem Schema und ohne Textfeld', async () => {
      const wrapper = await mountWithList([{ name: 'gymabc' }, { name: 'real' }], 'gymabc');

      expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('gymabc');
      expect(wrapper.findAll('input[type="text"]')).toHaveLength(2);
    });

    it('wählt „Andere …“ vor, wenn das Schema nicht in der Liste steht', async () => {
      const wrapper = await mountWithList([{ name: 'real' }], 'gymabc');

      expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('__manual__');
      expect(wrapper.findAll('input[type="text"]')).toHaveLength(3);
    });
  });
});
