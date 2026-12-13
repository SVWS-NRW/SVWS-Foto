import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import AssignmentMark from './AssignmentMark.vue';

describe('AssignmentMark', () => {
  it('zeigt im Zustand assigned den Haken', () => {
    const wrapper = mount(AssignmentMark, { props: { state: 'assigned' } });

    expect(wrapper.classes()).toContain('assignment-mark--assigned');
    // Der Haken ist ein Streckenzug aus drei Punkten, das Minus eine Gerade.
    expect(wrapper.get('.assignment-mark__badge').attributes('d')).toBe('M10.8 9.2l2.4 2.8 5.4-6.4');
  });

  it('zeigt im Zustand decoupled das Minus', () => {
    const wrapper = mount(AssignmentMark, { props: { state: 'decoupled' } });

    expect(wrapper.classes()).toContain('assignment-mark--decoupled');
    expect(wrapper.get('.assignment-mark__badge').attributes('d')).toBe('M11 8.2h7.6');
  });

  it('gibt den Titel als Beschriftung und als SVG-Titel aus', () => {
    const wrapper = mount(AssignmentMark, { props: { state: 'assigned', title: 'Foto zugeordnet' } });

    expect(wrapper.attributes('aria-label')).toBe('Foto zugeordnet');
    expect(wrapper.get('title').text()).toBe('Foto zugeordnet');
  });
});
