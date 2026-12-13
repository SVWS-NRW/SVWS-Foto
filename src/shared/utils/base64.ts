/**
 * Wandelt einen Base64-String (ohne `data:`-Präfix) in einen {@link Blob} um.
 *
 * SVWS liefert Fotos als reines Base64 im `foto`-Feld der Stammdaten. Für den
 * Foto-Editor und die Skalierung wird jedoch ein Blob benötigt. Diese Umwandlung
 * geschieht rein clientseitig (kein `fetch`), damit sie synchron und testbar bleibt.
 *
 * @param base64 - Base64-kodierte Bilddaten ohne `data:`-Präfix
 * @param mimeType - MIME-Typ des Blobs (Standard: `image/jpeg`, wie von SVWS geliefert)
 * @returns Blob mit den dekodierten Bytes
 */
export function base64ToBlob(base64: string, mimeType = 'image/jpeg'): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}
