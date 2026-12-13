import type { SecretStorage } from './platform.types';

/** Vom Electron-Preload als `window.svwsFoto` bereitgestellte Brücke. */
export interface SvwsFotoBridge {
  readonly secrets: SecretStorage;
  setTrustSelfSigned(origin: string, isTrusted: boolean): Promise<void>;
  readImpressum(): Promise<string | null>;
}

declare global {
  interface Window {
    svwsFoto?: SvwsFotoBridge;
  }
}
