import { describe, it, expect } from 'vitest';
import { sharedFaceDetectionService } from './face-detection.provider';
import { FaceDetectionService } from './face-detection.service';

describe('sharedFaceDetectionService', () => {
  it('liefert dieselbe Instanz, damit die WASM-Runtime nur einmal geladen wird', () => {
    expect(sharedFaceDetectionService()).toBe(sharedFaceDetectionService());
    expect(sharedFaceDetectionService()).toBeInstanceOf(FaceDetectionService);
  });
});
