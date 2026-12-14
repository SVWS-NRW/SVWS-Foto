import { afterEach, describe, expect, it } from 'vitest';
import { NoopSecretStorage } from './secret-storage.service';

describe('NoopSecretStorage', () => {
  afterEach(() => localStorage.clear());

  it('ist nicht verfügbar und liefert nichts', async () => {
    const storage = new NoopSecretStorage();
    await expect(storage.isAvailable()).resolves.toBe(false);
    await expect(storage.get()).resolves.toBeNull();
  });

  it('set wirft nie und legt nichts in localStorage ab', async () => {
    const storage = new NoopSecretStorage();
    await expect(storage.set()).resolves.toBeUndefined();
    await expect(storage.remove()).resolves.toBeUndefined();
    expect(localStorage.length).toBe(0);
    expect(JSON.stringify(Object.entries(localStorage))).toBe('[]');
  });
});
