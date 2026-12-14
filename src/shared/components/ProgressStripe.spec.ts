import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ProgressStripe from './ProgressStripe.vue';

describe('ProgressStripe', () => {
  it('setzt Füllbreite und Beschriftung auf den gerundeten Wert', () => {
    const wrapper = mount(ProgressStripe, { props: { value: 42.4 } });

    expect(wrapper.get('.stripe__fill').attributes('style')).toContain('width: 42%');
    expect(wrapper.get('.stripe__label').text()).toBe('42%');
  });

  it('beschneidet die obere Beschriftung genau auf die Füllbreite', () => {
    const wrapper = mount(ProgressStripe, { props: { value: 30 } });

    expect(wrapper.get('.stripe__label--on-fill').attributes('style')).toContain('inset(0 70% 0 0)');
  });

  it('zeigt bei 0 % keine helle Schrift und bei 100 % die volle', () => {
    const empty = mount(ProgressStripe, { props: { value: 0 } });
    const voll = mount(ProgressStripe, { props: { value: 100 } });

    expect(empty.get('.stripe__label--on-fill').attributes('style')).toContain('inset(0 100% 0 0)');
    expect(voll.get('.stripe__label--on-fill').attributes('style')).toContain('inset(0 0% 0 0)');
  });

  it('begrenzt Werte außerhalb von 0..100', () => {
    expect(
      mount(ProgressStripe, { props: { value: -20 } })
        .get('.stripe__label')
        .text()
    ).toBe('0%');
    expect(
      mount(ProgressStripe, { props: { value: 250 } })
        .get('.stripe__label')
        .text()
    ).toBe('100%');
  });

  it('meldet den Wert nur einmal an Hilfsmittel', () => {
    const wrapper = mount(ProgressStripe, { props: { value: 55 } });

    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('55');
    expect(wrapper.get('.stripe__label--on-fill').attributes('aria-hidden')).toBe('true');
  });
});
