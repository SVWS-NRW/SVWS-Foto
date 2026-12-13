import { describe, it, expect, vi, beforeEach } from 'vitest';
import { saveFileAs } from './save-file-as';

let saveFile = vi.fn();
vi.mock('@/shared/platform/platform', () => ({
  getPlatformFiles: () => ({ saveFile: (...args: unknown[]) => saveFile(...args) }),
}));

const daten = new Uint8Array([1, 2, 3]);

describe('saveFileAs', () => {
  beforeEach(() => {
    saveFile = vi.fn();
  });

  it('reicht Dateiname und Inhalt als JPEG-Blob an den Adapter', async () => {
    saveFile.mockResolvedValue(true);

    await expect(saveFileAs(daten, 'Mohnblume_Anna.jpg')).resolves.toBe(true);

    const [name, blob] = saveFile.mock.calls[0] as [string, Blob];
    expect(name).toBe('Mohnblume_Anna.jpg');
    expect(blob.type).toBe('image/jpeg');
    expect(blob.size).toBe(3);
  });

  it('meldet einen Abbruch als false', async () => {
    saveFile.mockResolvedValue(false);

    await expect(saveFileAs(daten, 'egal.jpg')).resolves.toBe(false);
  });

  it('reicht einen Schreibfehler weiter', async () => {
    saveFile.mockRejectedValue(new Error('Zugriff verweigert'));

    await expect(saveFileAs(daten, 'x.jpg')).rejects.toThrow('Zugriff verweigert');
  });
});
