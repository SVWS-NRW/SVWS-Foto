/**
 * Angaben für den „Über diese Software“-Dialog.
 *
 * Repository-Adresse und Version stammen aus `package.json` (über die
 * Vite-Konstanten) und werden nirgends sonst gepflegt.
 */
export const APP_INFO = {
  name: 'SVWS Foto',
  description: 'Schülerfotos und Ausweisbilder für den SVWS-Server aufnehmen, zuordnen und speichern.',
  version: __APP_VERSION__,
  copyright: '© 2026 Thomas Hann (Schulverwaltung NRW) · BSD-3-Clause',
  repositoryUrl: __APP_REPOSITORY__,
  issuesUrl: `${__APP_REPOSITORY__}/issues`,
} as const;
