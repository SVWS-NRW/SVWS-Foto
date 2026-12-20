import type { StoredConnection } from '../types/connection.types';
import { readSvwsToolsConfig } from './svws-tools-config';

/**
 * Standardwerte, solange nichts gespeichert wurde.
 *
 * Gibt die Vorbelegung der SVWS-Tools (`svws-tools-config.js`) Serveradresse oder
 * Schema vor, gelten diese (auch vor gespeicherten Werten, siehe `CredentialStorageService`). Sonst ist die Serveradresse mit der Herkunft der
 * Web-App vorbelegt, wenn diese per `http:` oder `https:` ausgeliefert wird: Der
 * Browser erlaubt ohnehin nur den Server derselben Herkunft, und dort liegt die
 * Web-App meist. Unter `file:` (Desktop-App) gibt es keine brauchbare Herkunft;
 * dann bleibt nur das Protokoll vorgegeben.
 */
export function defaultConnection(): StoredConnection {
  const isServed =
    typeof location !== 'undefined' && (location.protocol === 'https:' || location.protocol === 'http:');
  const tools = readSvwsToolsConfig();
  return {
    baseUrl: tools.serverUrl ?? (isServed ? location.origin : 'https://'),
    schema: tools.schema ?? '',
    username: '',
    password: null,
    rememberPassword: false,
    targetSize: 500,
    trustSelfSigned: false,
    einwilligungsart: 'auto',
  };
}
