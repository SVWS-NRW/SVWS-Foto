import { describe, it, expect, vi, afterEach } from 'vitest';
import { computed } from 'vue';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import PersonModeSwitch from './PersonModeSwitch.vue';

const switchMode = vi.fn();

vi.mock('../composables/usePersonMode', () => ({
  usePersonMode: () => ({
    modus: computed(() => 'schueler'),
    optionen: computed(() => [
      { value: 'schueler', text: 'Schüler', icon: 'pi pi-users', disabled: false, grund: '' },
      { value: 'lehrer', text: 'Lehrkräfte', icon: 'pi pi-id-card', disabled: false, grund: '' },
    ]),
    hasOpenAssignments: computed(() => true),
    switchMode,
  }),
}));

/** Die beiden Schaltflächen des Umschalters, in der Reihenfolge Schüler, Lehrkräfte. */
function toggles(wrapper: VueWrapper): HTMLElement[] {
  return wrapper.findAll('button').map((button) => button.element);
}

/** Die Schaltfläche im (teleportierten) Rückfrage-Dialog mit dieser Beschriftung. */
function dialogButton(label: string): HTMLButtonElement {
  const button = [...document.body.querySelectorAll<HTMLButtonElement>('.p-dialog button')].find(
    (element) => element.textContent?.trim() === label
  );
  if (!button) throw new Error(`Schaltfläche „${label}“ fehlt`);
  return button;
}

describe('PersonModeSwitch', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    switchMode.mockReset();
  });

  it('zeigt nach „Abbrechen“ wieder den bisherigen Personenkreis an', async () => {
    const wrapper = mount(PersonModeSwitch, { global: { plugins: [PrimeVue] }, attachTo: document.body });
    toggles(wrapper)[1]?.click();
    await flushPromises();
    dialogButton('Abbrechen').click();
    await flushPromises();

    const [schueler, lehrer] = toggles(wrapper);
    expect(switchMode).not.toHaveBeenCalled();
    expect(schueler?.getAttribute('aria-pressed')).toBe('true');
    expect(lehrer?.getAttribute('aria-pressed')).toBe('false');
    wrapper.unmount();
  });
});
