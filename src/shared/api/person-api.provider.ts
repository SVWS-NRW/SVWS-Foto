import { SchuelerApiService } from './schueler-api.service';
import type { PersonFotoApi, PersonFotoPatch } from './person-foto-api';
import type { PersonFoto } from '@/shared/types/domain.types';

/**
 * Der Fotozugriff des **jeweils aktiven** Personenkreises.
 *
 * **Warum ein durchreichendes Objekt und keine Fabrik:** Composables und
 * Dienste holen sich ihren Zugriff einmal beim Erzeugen. Bekämen sie dabei den
 * Dienst selbst, arbeiteten sie nach dem Umschalten weiter auf dem alten
 * Personenkreis — ein im Lehrermodus gespeichertes Foto landete in den
 * Schülerstammdaten. Sie halten deshalb **dieses** Objekt fest; welcher Dienst
 * dahinter steckt, wird bei jedem einzelnen Aufruf neu entschieden.
 *
 * **Warum ein Modul-Singleton und kein Store-Zugriff:** Der API-Wrapper liegt
 * unter den Composables und darf nichts aus ihnen oder aus den Stores
 * importieren (Schichtenmodell). Die Anwendungsschicht kennt beide Seiten und
 * reicht die Auswahl hier hinein.
 *
 * **Die Vorgabe ist der Schülerdienst.** Ohne gesetzte Auswahl arbeitet die
 * Anwendung wie vor dem Lehrermodus; nur so bleiben Tests und Werkzeuge
 * unberührt, die einen Wrapper einzeln benutzen.
 */
class PersonApiProvider implements PersonFotoApi {
  private auswahl: (() => PersonFotoApi) | null = null;

  /**
   * Setzt die Auswahl. Wird von der Anwendungsschicht beim Start und bei jedem
   * Moduswechsel gesetzt; `null` stellt die Vorgabe wieder her.
   */
  setSelector(auswahl: (() => PersonFotoApi) | null): void {
    this.auswahl = auswahl;
  }

  /** Der Zugriff des aktiven Personenkreises. */
  aktuell(): PersonFotoApi {
    return this.auswahl === null ? new SchuelerApiService() : this.auswahl();
  }

  /** Blockgröße des aktiven Zugriffs (Schüler 25, Lehrkräfte 1). */
  get chunkSize(): number {
    return this.aktuell().chunkSize;
  }

  /** @inheritdoc */
  async getFoto(id: number): Promise<PersonFoto> {
    return this.aktuell().getFoto(id);
  }

  /** @inheritdoc */
  async getFotos(ids: readonly number[]): Promise<Map<number, string>> {
    return this.aktuell().getFotos(ids);
  }

  /** @inheritdoc */
  async getPersonIdsWithPhoto(ids: readonly number[]): Promise<number[]> {
    return this.aktuell().getPersonIdsWithPhoto(ids);
  }

  /** @inheritdoc */
  async patchFoto(patch: PersonFotoPatch): Promise<void> {
    await this.aktuell().patchFoto(patch);
  }

  /** @inheritdoc */
  async patchFotosBatch(patches: readonly PersonFotoPatch[]): Promise<void> {
    await this.aktuell().patchFotosBatch(patches);
  }
}

/** Der Zugriffsweg dieser Sitzung. */
export const personApi = new PersonApiProvider();
