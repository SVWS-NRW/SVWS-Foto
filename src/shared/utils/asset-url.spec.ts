import { describe, it, expect } from 'vitest';
import { assetUrl } from './asset-url';

describe('assetUrl', () => {
  it('löst im Desktop-Paket gegen die index.html auf (file:)', () => {
    expect(assetUrl('mediapipe/wasm', 'file:///C:/app/dist/index.html')).toBe(
      'file:///C:/app/dist/mediapipe/wasm'
    );
  });

  it('bleibt in der Web-App unter einem Unterpfad', () => {
    expect(assetUrl('models/blaze_face_short_range.tflite', 'https://host/tools/foto/')).toBe(
      'https://host/tools/foto/models/blaze_face_short_range.tflite'
    );
    expect(assetUrl('mediapipe/wasm', 'https://host/tools/foto/index.html')).toBe(
      'https://host/tools/foto/mediapipe/wasm'
    );
  });

  it('nutzt ohne Angabe die Basis des Dokuments', () => {
    expect(assetUrl('models/x.tflite')).toBe(new URL('models/x.tflite', document.baseURI).href);
  });
});
