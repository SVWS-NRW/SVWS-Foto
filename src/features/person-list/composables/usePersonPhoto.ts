import { ref, watch, type Ref } from 'vue';
import { personApi } from '@/shared/api/person-api.provider';
import type { PersonFotoApi } from '@/shared/api/person-foto-api';

/** Reaktive Vorschau des in SVWS gespeicherten Schülerfotos. */
export interface StudentPhoto {
  /** Anzeigefertige `data:`-URL, `null` wenn kein Foto vorliegt. */
  readonly previewUrl: Ref<string | null>;
  readonly isLoading: Ref<boolean>;
}

/** Verpackt die Base64-Nutzdaten aus SVWS in eine anzeigefertige `data:`-URL. */
function toDataUrl(foto: string | null): string | null {
  return foto === null ? null : `data:image/jpeg;base64,${foto}`;
}

/**
 * Lädt das in SVWS gespeicherte Foto des gewählten Schülers und hält es als
 * anzeigefertige `data:`-URL bereit.
 *
 * Wechselt die Auswahl, während eine Anfrage noch läuft, wird deren Ergebnis
 * verworfen: sonst kann eine spät eintreffende Antwort das Foto des inzwischen
 * gewählten Schülers überschreiben (beim schnellen Durchklicken der Liste).
 *
 * @param idSchueler - Getter auf die gewählte Schüler-ID; `null` = keine Auswahl
 * @param version - Getter auf einen Zähler, der bei jeder Änderung eines
 *        gespeicherten Fotos steigt; ändert er sich, wird neu geladen
 * @param api - Foto-API des aktiven Modus; Vorgabe ist der Provider, im Test eine Attrappe
 */
export function usePersonPhoto(
  idSchueler: () => number | null,
  version: () => number = () => 0,
  api: PersonFotoApi = personApi
): StudentPhoto {
  const previewUrl = ref<string | null>(null);
  const isLoading = ref(false);

  // Laufende Nummer der jüngsten Anfrage — ältere Antworten werden verworfen.
  let latestRequest = 0;

  async function load(id: number | null): Promise<void> {
    const request = ++latestRequest;
    previewUrl.value = null;
    if (id === null) {
      isLoading.value = false;
      return;
    }
    isLoading.value = true;
    try {
      const foto = await api.getFoto(id);
      if (request === latestRequest) {
        previewUrl.value = toDataUrl(foto);
      }
    } catch {
      // Ein fehlendes Vorschaubild ist kein Grund, die Liste zu stören.
      if (request === latestRequest) {
        previewUrl.value = null;
      }
    } finally {
      if (request === latestRequest) {
        isLoading.value = false;
      }
    }
  }

  watch([idSchueler, version], ([id]) => void load(id), { immediate: true });

  return { previewUrl, isLoading };
}
