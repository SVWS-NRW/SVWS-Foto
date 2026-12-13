import { describe, it, expect, vi, afterEach } from 'vitest';
import { JpegEncoderService } from './jpeg-encoder.service';

const encoder = new JpegEncoderService();

describe('JpegEncoderService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('kodiert als JPEG mit Qualität 0,92', async () => {
    const canvas = document.createElement('canvas');
    const result = new Blob(['x'], { type: 'image/jpeg' });
    const toBlob = vi.spyOn(canvas, 'toBlob').mockImplementation((callback) => callback(result));
    const toDataURL = vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/jpeg;base64,AAAB');

    await expect(encoder.toBlob(canvas)).resolves.toBe(result);
    encoder.toBase64(canvas);

    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.92);
    expect(toDataURL).toHaveBeenCalledWith('image/jpeg', 0.92);
  });

  it('liefert Base64 ohne data-Präfix', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/jpeg;base64,AAAB');

    expect(encoder.toBase64(canvas)).toBe('AAAB');
  });

  it('lässt reine Base64-Daten unverändert', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'toDataURL').mockReturnValue('AAAB');

    expect(encoder.toBase64(canvas)).toBe('AAAB');
  });

  it('meldet ein leeres Encoding-Ergebnis als Encoding-Fehler', async () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'toBlob').mockImplementation((callback) => callback(null));

    await expect(encoder.toBlob(canvas)).rejects.toMatchObject({ kind: 'encode' });
  });
});
