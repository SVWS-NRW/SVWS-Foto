import { ref, type Ref } from 'vue';
import { getElectronBridge } from '@/shared/platform/platform';
import datenschutzMarkdown from '../../../../docs/datenschutz.md?raw';
import { ImpressumLoaderService } from '../services/impressum-loader.service';
import { MarkdownRendererService } from '../services/markdown-renderer.service';
import { loadScript } from '../services/script-loader';

/** Das Benutzerhandbuch, von GitHub Pages aus `docs/` des Branches `develop` erzeugt. */
export const HANDBUCH_URL = 'https://svws-nrw.github.io/SVWS-Foto/';

/** Rückgabe von {@link useLegalTexts}. */
export interface LegalTexts {
  /** Adresse des Benutzerhandbuchs. */
  readonly helpUrl: string;
  /** Datenschutzhinweise als bereinigtes HTML. */
  readonly privacyHtml: string;
  /** Impressum als bereinigtes HTML; leer, bis es geladen ist. */
  readonly impressumHtml: Ref<string>;
  readonly isImpressumLoading: Ref<boolean>;
  /** Anwendertext, wenn das Impressum nicht geladen werden konnte, sonst leer. */
  readonly impressumError: Ref<string>;
  /** Lädt das Impressum beim ersten Aufruf; weitere Aufrufe nach einem Fehler laden erneut. */
  loadImpressum(): Promise<void>;
}

/**
 * Texte für Hilfe, Impressum und Datenschutzhinweise am Login.
 *
 * Die Datenschutzhinweise sind beim Bauen eingebettet; das Impressum wird erst
 * beim Öffnen geladen, weil die Schule es neben der Anwendung ablegt.
 */
export function useLegalTexts(): LegalTexts {
  const renderer = new MarkdownRendererService();
  const loader = new ImpressumLoaderService(getElectronBridge(), loadScript);
  const impressumHtml = ref('');
  const isImpressumLoading = ref(false);
  const impressumError = ref('');

  async function loadImpressum(): Promise<void> {
    if (isImpressumLoading.value || impressumHtml.value !== '') return;
    isImpressumLoading.value = true;
    impressumError.value = '';
    try {
      impressumHtml.value = renderer.toSafeHtml(await loader.load());
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unbekannter Fehler.';
      impressumError.value = `Das Impressum konnte nicht geladen werden. ${reason}`;
    } finally {
      isImpressumLoading.value = false;
    }
  }

  return {
    helpUrl: HANDBUCH_URL,
    // Den Titel zeigt die Kopfzeile des Dialogs; die Datei behält ihn für GitHub.
    privacyHtml: renderer.toSafeHtml(datenschutzMarkdown, { dropLeadingTitle: true }),
    impressumHtml,
    isImpressumLoading,
    impressumError,
    loadImpressum,
  };
}
