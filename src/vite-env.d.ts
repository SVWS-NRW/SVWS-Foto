/// <reference types="vite/client" />

/** Repository-Adresse ohne `.git`; Vite setzt sie beim Bauen aus `package.json`. */
declare const __APP_REPOSITORY__: string;
/** Version aus `package.json`; Vite setzt sie beim Bauen. */
declare const __APP_VERSION__: string;
