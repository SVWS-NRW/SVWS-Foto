import type { PersonFoto } from '@/shared/types/domain.types';

/**
 * Normalisiert das Foto-Feld der Stammdaten: nur ein nicht leerer Text gilt als
 * Foto, alles andere (`null`, fehlend, leer) als „kein Foto“.
 *
 * @param foto - Wert des Felds `foto` aus den Stammdaten
 */
export function photoOrNull(foto: string | null | undefined): PersonFoto {
  return typeof foto === 'string' && foto.length > 0 ? foto : null;
}
