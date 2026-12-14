import { describe, it, expect } from 'vitest';
import { base64ToBlob } from './base64';

describe('base64ToBlob', () => {
  it('dekodiert Base64 zu den korrekten Bytes', async () => {
    // "Hi" -> Base64 "SGk="
    const blob = base64ToBlob('SGk=', 'text/plain');
    expect(blob.type).toBe('text/plain');
    expect(await blob.text()).toBe('Hi');
  });

  it('nutzt image/jpeg als Standard-MIME-Typ', () => {
    const blob = base64ToBlob('SGk=');
    expect(blob.type).toBe('image/jpeg');
  });

  it('ergibt einen leeren Blob für einen leeren String', () => {
    const blob = base64ToBlob('');
    expect(blob.size).toBe(0);
  });
});
