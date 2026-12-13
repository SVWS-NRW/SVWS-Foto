import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import LoginErrorMessage from './LoginErrorMessage.vue';
import type { ErrorPresentation } from '@/shared/services/error-presentation.service';

const netzwerk: ErrorPresentation = {
  headline: 'Der Server ist nicht erreichbar.',
  details: 'Der Server ist nicht erreichbar (https://localhost). (Failed to fetch)',
};

function mountMessage(error: ErrorPresentation): VueWrapper {
  return mount(LoginErrorMessage, { props: { error } });
}

describe('LoginErrorMessage', () => {
  it('zeigt die Kurzfassung', () => {
    expect(mountMessage(netzwerk).text()).toContain('Der Server ist nicht erreichbar.');
  });

  it('hält den Volltext bis zum Klick auf den Aufklapper zurück', async () => {
    const wrapper = mountMessage(netzwerk);
    expect(wrapper.text()).not.toContain('Failed to fetch');

    await wrapper.get('.login-error__toggle').trigger('click');

    expect(wrapper.text()).toContain('Failed to fetch');
  });

  it('bietet ohne Details keinen Aufklapper an', () => {
    const wrapper = mountMessage({ headline: 'Anmeldung fehlgeschlagen.', details: null });

    expect(wrapper.find('.login-error__toggle').exists()).toBe(false);
  });

  it('klappt bei einer neuen Meldung wieder zu', async () => {
    const wrapper = mountMessage(netzwerk);
    await wrapper.get('.login-error__toggle').trigger('click');

    await wrapper.setProps({
      error: { headline: 'Anmeldung fehlgeschlagen.', details: 'Anmeldung fehlgeschlagen. (401)' },
    });

    expect(wrapper.text()).not.toContain('401');
  });

  it('meldet den Aufklappzustand an Hilfsmittel', async () => {
    const wrapper = mountMessage(netzwerk);
    const toggle = wrapper.get('.login-error__toggle');
    expect(toggle.attributes('aria-expanded')).toBe('false');

    await toggle.trigger('click');

    expect(toggle.attributes('aria-expanded')).toBe('true');
  });
});
