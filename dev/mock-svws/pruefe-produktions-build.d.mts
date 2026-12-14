/** Spuren des Mock, nach denen im Build gesucht wird. */
export const MOCK_MARKER: string[];
/** Baut im Produktionsmodus und nennt die Funde (`Datei (Marker)`) (leer = sauber). */
export function pruefeProduktionsBuild(projektOrdner: string): Promise<string[]>;
