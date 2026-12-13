import type { EinwilligungsartWahl } from '@/features/consent/services/consent.service';

/** Persistierte Verbindungseinstellungen (ohne Kennwort, sofern nicht gewünscht). */
export interface StoredConnection {
  readonly baseUrl: string;
  readonly schema: string;
  readonly username: string;
  /** Nur gesetzt, wenn der Anwender "Kennwort merken" gewählt hat. */
  readonly password: string | null;
  /** Ob das Kennwort bei erfolgreicher Anmeldung sicher gemerkt werden soll. */
  readonly rememberPassword: boolean;
  /** Zuletzt genutzte Zielgröße der längeren Bildseite in Pixel. */
  readonly targetSize: number;
  /** Ob selbstsignierte Zertifikate akzeptiert werden sollen. */
  readonly trustSelfSigned: boolean;
  /** Welche Einwilligungsart das Foto-Badge auswertet (siehe {@link EinwilligungsartWahl}). */
  readonly einwilligungsart: EinwilligungsartWahl;
}
