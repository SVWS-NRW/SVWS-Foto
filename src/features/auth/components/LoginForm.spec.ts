import { describe, it, expect } from 'vitest';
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
});
