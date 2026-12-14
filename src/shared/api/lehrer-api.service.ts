import { SVWS_OPERATIONS as OPS } from './http/svws-operations';
import type { SvwsHttpClient } from './http/svws-http-client';
import { photoOrNull } from './photo-or-null';
import { svwsConnection } from './svws-connection.service';
import type { PersonFotoApi, PersonFotoPatch } from './person-foto-api';
import { guards } from './types/guards';
import { isLehrerListeEintrag } from './types/lehrer-liste-eintrag.guard';
import { isLehrerStammdaten } from './types/lehrer-stammdaten.guard';
import type { LehrerListeEintragDaten, LehrerStammdatenDaten } from './types/lehrer.types';
import type { LehrerListeEintrag, PersonFoto } from '@/shared/types/domain.types';

/**
 * Die Lehrkräfte der Schule samt Fotostatus.
 *
 * Beides kommt aus **einem** gebündelten Abruf: Die Stammdaten enthalten das
 * Bild, und wer es hat, steht damit fest. Anders als bei den Schülern braucht
 * es dafür kein Nachladen je sichtbarer Zeile.
 */
export interface LehrerListe {
  readonly lehrer: LehrerListeEintrag[];
  /** IDs derer, an denen bereits ein Foto in SVWS hängt. */
  readonly personIdsWithPhoto: number[];
}

const eintragListe = guards.listOf(isLehrerListeEintrag);
const stammdatenListe = guards.listOf(isLehrerStammdaten);

/**
 * Geschlechtskennzahl des SVWS-Katalogs -> Kürzel; unbekannte Kennzahlen gelten als `x`.
 *
 * Workaround: Die beiden Endpunkte sprechen nicht dieselbe Sprache — die Lehrerstammdaten
 * führen das Geschlecht als Kennzahl, die Schülerliste als Kürzel. SVWS Foto kennt
 * nur das Kürzel (Platzhalter-Silhouette); unbekannte Zahlen werden zu `x` („ohne
 * Angabe“) statt zu einem Fehler, weil der Wert nur Beiwerk ist. Siehe docs/adr/0005.
 */
const GESCHLECHT_KUERZEL: ReadonlyMap<number, string> = new Map([
  [3, 'm'],
  [4, 'w'],
  [5, 'd'],
  [6, 'x'],
]);

/** Ein getrimmter Text oder `undefined`, wenn nichts Sichtbares darin steht. */
function textOrUndefined(value: string | null | undefined): string | undefined {
  const text = value?.trim() ?? '';
  return text === '' ? undefined : text;
}

/** Die Angaben, die nur in den Stammdaten stehen; ohne Stammdatensatz die Vorgabewerte. */
function fromStammdaten(
  stammdaten: LehrerStammdatenDaten | undefined
): Pick<LehrerListeEintrag, 'geschlecht' | 'geburtsdatum' | 'personalTyp' | 'istSichtbar'> {
  return {
    geschlecht: GESCHLECHT_KUERZEL.get(stammdaten?.geschlecht ?? -1) ?? 'x',
    geburtsdatum: textOrUndefined(stammdaten?.geburtsdatum) ?? null,
    personalTyp: textOrUndefined(stammdaten?.personalTyp) ?? '',
    istSichtbar: stammdaten?.istSichtbar !== false,
  };
}

/** Verbindet einen Listeneintrag mit seinen Stammdaten (sofern vorhanden) zum Domänentyp. */
function toLehrer(
  entry: LehrerListeEintragDaten,
  stammdaten: LehrerStammdatenDaten | undefined
): LehrerListeEintrag {
  return {
    id: entry.id,
    kuerzel: textOrUndefined(entry.kuerzel) ?? '',
    nachname: entry.nachname.trim(),
    vorname: textOrUndefined(entry.vorname) ?? '',
    istAktiv: entry.istAktiv !== false,
    ...fromStammdaten(stammdaten),
  };
}

/**
 * Zugriff auf die Lehrerdaten des SVWS-Servers.
 *
 * Bindet die Lehrer-Endpunkte an die Namen und Domänentypen von SVWS Foto und
 * erfüllt den {@link PersonFotoApi}-Vertrag, damit Editor, Webcam, Vorschau und
 * Speichern nicht wissen müssen, wessen Foto sie gerade bearbeiten.
 */
export class LehrerApiService implements PersonFotoApi {
  /**
   * Einzeln — `PATCH /lehrer/stammdaten` (Array) gibt es nicht. Geprüft gegen
   * die OpenAPI-Beschreibung des SVWS-Servers 1.5.0: dort existiert für
   * `/lehrer/stammdaten` nur `POST` (Abruf), kein Sammel-`PATCH`; ein Block
   * umfasst deshalb genau ein Foto. Siehe docs/adr/0005.
   */
  readonly chunkSize = 1;

  constructor(private readonly client: () => SvwsHttpClient = () => svwsConnection.requireClient()) {}

  /**
   * Lädt alle Lehrkräfte samt Fotostatus.
   *
   * @remarks Zwei Serverabrufe für die ganze Schule (Liste, dann gebündelte
   *          Stammdaten) — die Bilddaten werden verworfen, es bleibt nur das
   *          Kennzeichen. Eine Lehrkraft ohne Stammdatensatz bleibt in der
   *          Liste, nur ohne Zusatzangaben.
   */
  async getLehrerListe(): Promise<LehrerListe> {
    const roh = await this.client().request(OPS.lehrerListe, {}, guards.array);
    // Workaround: Ein Listeneintrag ohne Nachnamen ist unbrauchbar — er ließe sich weder
    // anzeigen noch einem Foto zuordnen — und entfällt, wie es das Paket tat.
    // Siehe docs/adr/0005.
    const entries = eintragListe(roh).filter((entry) => textOrUndefined(entry.nachname) !== undefined);
    const stammdaten = await this.loadStammdaten(entries.map((entry) => entry.id));
    const nachId = new Map(stammdaten.map((satz) => [satz.id, satz]));
    return {
      // Ausdrücklich Feld für Feld: Der Titel („Dr.“) gehört nicht in eine Fotoverwaltung.
      lehrer: entries.map((entry) => toLehrer(entry, nachId.get(entry.id))),
      personIdsWithPhoto: stammdaten.filter((satz) => photoOrNull(satz.foto) !== null).map((satz) => satz.id),
    };
  }

  /**
   * Liest das gespeicherte Foto einer Lehrkraft.
   *
   * @param idLehrer - interne Lehrer-ID
   * @returns Base64-JPG oder `null`, wenn kein Foto hinterlegt ist
   */
  async getFoto(idLehrer: number): Promise<PersonFoto> {
    const stammdaten = await this.client().request(OPS.lehrerStammdaten, { idLehrer }, isLehrerStammdaten);
    return photoOrNull(stammdaten.foto);
  }

  /**
   * Liest die gespeicherten Fotos mehrerer Lehrkräfte in einem Abruf.
   *
   * @param ids - Lehrer-IDs
   * @returns Zuordnung Lehrer-ID -> Base64-JPG; wer kein Foto hat, fehlt
   */
  async getFotos(ids: readonly number[]): Promise<Map<number, string>> {
    const bilder = new Map<number, string>();
    for (const satz of await this.loadStammdaten(ids)) {
      const foto = photoOrNull(satz.foto);
      if (foto !== null) {
        bilder.set(satz.id, foto);
      }
    }
    return bilder;
  }

  /**
   * Liest, an welchen Lehrkräften ein Foto hängt.
   *
   * @param ids - Lehrer-IDs
   */
  async getPersonIdsWithPhoto(ids: readonly number[]): Promise<number[]> {
    return [...(await this.getFotos(ids)).keys()];
  }

  /**
   * Speichert oder löscht das Foto einer einzelnen Lehrkraft.
   *
   * @param patch - Lehrer-ID und neues Foto (`null` löscht das Foto)
   * @remarks Der Körper enthält nur `foto`, **ohne** `id`: Der Server lehnt das Feld ab
   *          („Folgende Attribute werden für ein Patch nicht zugelassen: id“); die
   *          Kennung steht im Pfad. Er antwortet mit `200` und leerem Rumpf, nicht
   *          mit `204`. Siehe docs/adr/0005.
   */
  async patchFoto(patch: PersonFotoPatch): Promise<void> {
    await this.client().send(OPS.lehrerStammdatenAendern, { idLehrer: patch.id }, { foto: patch.foto });
  }

  /**
   * Speichert die Fotos mehrerer Lehrkräfte — **nacheinander**, weil die
   * Schnittstelle für Lehrkräfte keinen Sammel-PATCH kennt.
   *
   * Beim ersten Fehlschlag bricht der Vorgang ab; die bis dahin geschriebenen
   * Bilder bleiben in SVWS stehen. Weiterzumachen würde nur verschleiern, wie
   * viele Bilder tatsächlich angekommen sind.
   *
   * @param patches - je Lehrkraft ein Foto-Patch
   */
  async patchFotosBatch(patches: readonly PersonFotoPatch[]): Promise<void> {
    for (const patch of patches) {
      await this.patchFoto(patch);
    }
  }

  /** Holt die Stammdaten mehrerer Lehrkräfte gebündelt; ohne IDs entfällt der Abruf. */
  private async loadStammdaten(ids: readonly number[]): Promise<LehrerStammdatenDaten[]> {
    if (ids.length === 0) {
      return [];
    }
    return stammdatenListe(
      await this.client().request(OPS.lehrerStammdatenMehrere, {}, guards.array, [...ids])
    );
  }
}
