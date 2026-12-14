import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import PhotoTile from './PhotoTile.vue';
import type { PhotoTileViewModel } from '@/shared/types/photo-tile.types';

function tile(overrides: Partial<PhotoTileViewModel> = {}): PhotoTileViewModel {
  return {
    id: 'a.jpg',
    fileName: 'a.jpg',
    fileNameWithoutExtension: 'a',
    previewUrl: 'blob:x',
    displayName: 'a.jpg',
    status: 'unassigned',
    assignedPersonId: null,
    isEdited: false,
    ...overrides,
  };
}

describe('PhotoTile', () => {
  it('zeigt den Anzeigenamen und die Vorschau', () => {
    const wrapper = mount(PhotoTile, { props: { tile: tile(), isSelected: false } });

    expect(wrapper.text()).toContain('a.jpg');
    expect(wrapper.get('img').attributes('src')).toBe('blob:x');
  });

  it('emittiert select beim Klick ohne Zusatztasten', async () => {
    const wrapper = mount(PhotoTile, { props: { tile: tile(), isSelected: false } });

    await wrapper.trigger('click');

    expect(wrapper.emitted('select')?.[0]).toEqual(['a.jpg', { shift: false, toggle: false }]);
  });

  it('meldet Shift als Bereichsauswahl', async () => {
    const wrapper = mount(PhotoTile, { props: { tile: tile(), isSelected: false } });

    await wrapper.trigger('click', { shiftKey: true });

    expect(wrapper.emitted('select')?.[0]).toEqual(['a.jpg', { shift: true, toggle: false }]);
  });

  it('meldet Strg/Cmd als Umschalt-Auswahl', async () => {
    const wrapper = mount(PhotoTile, { props: { tile: tile(), isSelected: false } });

    await wrapper.trigger('click', { ctrlKey: true });

    expect(wrapper.emitted('select')?.[0]).toEqual(['a.jpg', { shift: false, toggle: true }]);
  });

  it('emittiert activate bei Doppelklick (der Aufrufer entscheidet)', async () => {
    const wrapper = mount(PhotoTile, { props: { tile: tile(), isSelected: false } });

    await wrapper.trigger('dblclick');

    expect(wrapper.emitted('activate')?.[0]).toEqual(['a.jpg']);
  });

  it('emittiert contextmenu beim Rechtsklick', async () => {
    const wrapper = mount(PhotoTile, { props: { tile: tile(), isSelected: false } });

    await wrapper.trigger('contextmenu');

    expect(wrapper.emitted('contextmenu')?.[0]?.[0]).toBe('a.jpg');
  });

  it('markiert die ausgewählte Kachel', () => {
    const wrapper = mount(PhotoTile, { props: { tile: tile(), isSelected: true } });

    expect(wrapper.classes()).toContain('photo-tile--selected');
  });

  it('zeigt ein Häkchen bei zugeordneter Kachel, aber keinen grünen Rahmen', () => {
    const wrapper = mount(PhotoTile, {
      props: { tile: tile({ status: 'assigned', assignedPersonId: 1 }), isSelected: false },
    });

    expect(wrapper.find('.check').exists()).toBe(true);
    expect(wrapper.classes()).not.toContain('photo-tile--selected');
  });

  it('pulsiert, wenn isPulsing gesetzt ist', () => {
    const wrapper = mount(PhotoTile, {
      props: { tile: tile({ status: 'assigned', assignedPersonId: 1 }), isSelected: false, isPulsing: true },
    });

    expect(wrapper.classes()).toContain('photo-tile--pulse');
  });
});
