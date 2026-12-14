/**
 * Löst ein gebündeltes Asset gegen die Basis-URL des Dokuments auf. Absolute
 * Pfade (`/mediapipe/…`) würden im Desktop-Paket (`file:///…/dist/index.html`)
 * auf das Laufwerk zeigen und in der Web-App unter einem Unterpfad
 * (`tools/foto/`) ins Leere laufen.
 *
 * @param path - Pfad relativ zur Anwendung, z. B. `models/x.tflite`
 * @param base - Basis-URL; Vorgabe ist die des aktuellen Dokuments
 * @returns absolute `file:`- bzw. `http(s):`-URL als Zeichenkette
 */
export function assetUrl(path: string, base: string = document.baseURI): string {
  return new URL(path, base).href;
}
