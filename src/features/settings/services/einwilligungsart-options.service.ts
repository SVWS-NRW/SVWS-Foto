import { ConsentService, type EinwilligungsartWahl } from '@/features/consent/services/consent.service';
import type { Einwilligungsart } from '@/shared/types/domain.types';

/** Ein Eintrag der Auswahlliste „Einwilligungsart“. */
export interface EinwilligungsartOption {
  readonly label: string;
  readonly value: EinwilligungsartWahl;
}

/**
 * Baut die Auswahlliste der Einwilligungsart im Einstellungsdialog.
 *
 * Die Arten sind im SVWS-Server frei definierbar, deshalb kann nur die Schule
 * sagen, welche „das Foto“ meint. Die Liste bietet „automatisch“ (mit der
 * vermuteten Art in Klammern), „keine“ und alle Arten der Schule an.
 */
export class EinwilligungsartOptionsService {
  /** @param consent - Auswertungslogik, die die Foto-Art vermutet */
  constructor(private readonly consent: ConsentService = new ConsentService()) {}

  /**
   * @param arten - Katalog aller Einwilligungsarten der Schule
   * @returns die Einträge in Anzeigereihenfolge
   */
  build(arten: readonly Einwilligungsart[]): EinwilligungsartOption[] {
    const vermutet = this.consent.findFotoEinwilligungsart(arten);
    return [
      {
        label: vermutet === null ? 'Automatisch erkennen' : `Automatisch erkennen (${vermutet.bezeichnung})`,
        value: 'auto',
      },
      { label: 'Keine — Spalte ausblenden', value: 'none' },
      ...arten.map((art) => ({ label: art.bezeichnung, value: art.id as EinwilligungsartWahl })),
    ];
  }
}
