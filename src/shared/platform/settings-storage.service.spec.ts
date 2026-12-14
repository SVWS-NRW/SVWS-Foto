import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalSettingsStorage } from './settings-storage.service';

describe('LocalSettingsStorage', () => {
  const storage = new LocalSettingsStorage();

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('speichert und lädt strukturierte Werte', () => {
    storage.save('k', { a: 1, b: ['x'] });
    expect(storage.load('k')).toEqual({ a: 1, b: ['x'] });
  });

  it('liefert undefined für fehlende oder unlesbare Einträge', () => {
    expect(storage.load('fehlt')).toBeUndefined();
    localStorage.setItem('kaputt', '{nicht json');
    expect(storage.load('kaputt')).toBeUndefined();
  });

  it('entfernt Einträge', () => {
    storage.save('k', 1);
    storage.remove('k');
    expect(storage.load('k')).toBeUndefined();
  });

  it('wirft nicht, wenn der Speicher gesperrt ist', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('voll');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('gesperrt');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('gesperrt');
    });
    expect(() => storage.save('k', 1)).not.toThrow();
    expect(() => storage.remove('k')).not.toThrow();
    expect(storage.load('k')).toBeUndefined();
  });
});
