import { SVWS_OPERATIONS as OPS } from './http/svws-operations';
import type { SvwsHttpClient } from './http/svws-http-client';
import { photoOrNull } from './photo-or-null';
import { svwsConnection } from './svws-connection.service';
import type { PersonFotoApi, PersonFotoPatch } from './person-foto-api';
import { guards } from './types/guards';
import { isJahrgangsDaten } from './types/jahrgangs-daten.guard';
import { isKlassenDaten } from './types/klassen-daten.guard';
import { isKursDaten } from './types/kurs-daten.guard';
import { isSchuelerListe } from './types/schueler-liste.guard';
import { isSchuelerListeEintrag } from './types/schueler-liste-eintrag.guard';
import { isSchuelerStammdaten } from './types/schueler-stammdaten.guard';
import type { SchuelerListeDaten, SchuelerStammdatenDaten } from './types/schueler.types';
import type { Jahrgang, Klasse, Kurs, PersonFoto, SchuelerListeEintrag } from '@/shared/types/domain.types';

/**
 * Anzahl Fotos je Batch-PATCH. Der SVWS-Server kennt keinen Datei-Upload; die
 * Bilder reisen als Base64 im JSON-Body. Ein kleiner Block hält den Body weit
 * unter üblichen Server-Limits (siehe docs/adr/0008).
 *
 * Steht hier an der API-Grenze, weil die Beschränkung zum Endpunkt gehört —
 * nicht zu einem einzelnen Feature, das ihn benutzt.
 */
export const BATCH_CHUNK_SIZE = 25;

/** Schülerliste eines Abschnitts inkl. der mitgelieferten Filterkataloge. */
export interface SchuelerListe {
  readonly schueler: SchuelerListeEintrag[];
  readonly klassen: Klasse[];
  readonly kurse: Kurs[];
  readonly jahrgaenge: Jahrgang[];
}

/** Schülerstammdaten, an denen ein nicht leeres Foto hängt. */
type StammdatenWithPhoto = SchuelerStammdatenDaten & { readonly foto: string };

const stammdatenListe = guards.listOf(isSchuelerStammdaten);
const eintragListe = guards.listOf(isSchuelerListeEintrag);
const klassenListe = guards.listOf(isKlassenDaten);
const kursListe = guards.listOf(isKursDaten);
const jahrgangListe = guards.listOf(isJahrgangsDaten);
const kursIds = guards.listOf(guards.number);

/**
 * Übersetzt die Antwort der Auswahlliste in die Domänentypen.
 *
 * Tolerant wie das frühere Paket: Einträge ohne `id` entfallen, fehlende
 * Textfelder werden mit Vorgaben aufgefüllt, statt die ganze Liste (und damit die
 * Anmeldung) scheitern zu lassen. Siehe docs/adr/0005.
 */
function toSchuelerListe(daten: SchuelerListeDaten): SchuelerListe {
  return {
    schueler: eintragListe(daten.schueler).map((entry) => ({
      id: entry.id,
      nachname: entry.nachname ?? '',
      vorname: entry.vorname ?? '',
      geschlecht: entry.geschlecht ?? '',
      geburtsdatum: entry.geburtsdatum ?? null,
      idKlasse: entry.idKlasse ?? 0,
      idJahrgang: entry.idJahrgang ?? 0,
      jahrgang: entry.jahrgang ?? '',
      status: entry.status ?? 0,
      kurse: kursIds(entry.kurse),
    })),
    // Das Kürzel einer Klasse ist in SVWS nullable; fehlt es, ist die Beschreibung die
    // einzige Beschriftung. Siehe docs/adr/0005.
    klassen: klassenListe(daten.klassen).map((klasse) => {
      const bezeichnung = klasse.beschreibung ?? '';
      return { id: klasse.id, kuerzel: klasse.kuerzel ?? bezeichnung, bezeichnung };
    }),
    // Nur sichtbare Kurse und Jahrgänge: unsichtbare sind ausgelaufen und stören die
    // Auswahl. Siehe docs/adr/0005.
    kurse: kursListe(daten.kurse)
      .filter((kurs) => kurs.istSichtbar === true)
      .map((kurs) => ({ id: kurs.id, kuerzel: kurs.kuerzel ?? '' })),
    // Ohne Kürzel (nullable in SVWS) dient die ID als Beschriftung, ohne Bezeichnung das Kürzel.
    jahrgaenge: jahrgangListe(daten.jahrgaenge)
      .filter((jahrgang) => jahrgang.istSichtbar === true)
      .map((jahrgang) => {
        const kuerzel = jahrgang.kuerzel ?? String(jahrgang.id);
        return { id: jahrgang.id, kuerzel, bezeichnung: jahrgang.bezeichnung ?? kuerzel };
      }),
  };
}

/** Körper eines Foto-PATCH: nur `id` und `foto`, mehr schreibt SVWS Foto nie. */
function toBody(patch: PersonFotoPatch): { id: number; foto: PersonFoto } {
  return { id: patch.id, foto: patch.foto };
}

/**
 * Zugriff auf die Schülerdaten des SVWS-Servers.
 *
 * Bindet die Schüler-Endpunkte an die Namen und Domänentypen von SVWS Foto.
 * Der Client wird erst beim Aufruf beschafft, weil die Verbindung der Sitzung
 * zum Zeitpunkt der Konstruktion noch nicht bestehen muss.
 */
export class SchuelerApiService implements PersonFotoApi {
  /** Ein Sammel-PATCH je Block — die Schnittstelle nimmt für Schüler ein Array. */
  readonly chunkSize = BATCH_CHUNK_SIZE;

  constructor(private readonly client: () => SvwsHttpClient = () => svwsConnection.requireClient()) {}

  /**
   * Lädt die Auswahlliste eines Schuljahresabschnitts inkl. der mitgelieferten
   * Filterkataloge (Klassen/Kurse/Jahrgänge) — spart die drei separaten
   * Katalog-Requests.
   *
   * @param idAbschnitt - ID des Schuljahresabschnitts
   */
  async getSchuelerListe(idAbschnitt: number): Promise<SchuelerListe> {
    const daten = await this.client().request(OPS.schuelerAuswahlliste, { idAbschnitt }, isSchuelerListe);
    return toSchuelerListe(daten);
  }

  /**
   * Liest das gespeicherte Foto eines Schülers.
   *
   * @param idSchueler - interne Schüler-ID
   * @returns Base64-JPG oder `null`, wenn kein Foto hinterlegt ist
   */
  async getFoto(idSchueler: number): Promise<PersonFoto> {
    const stammdaten = await this.client().request(
      OPS.schuelerStammdaten,
      { idSchueler },
      isSchuelerStammdaten
    );
    return photoOrNull(stammdaten.foto);
  }

  /**
   * Liest für mehrere Schüler, ob ein Foto hinterlegt ist.
   *
   * @param ids - Schüler-IDs eines Chunks (siehe `FotoStatusService`)
   * @returns IDs derjenigen Schüler, an denen ein nicht-leeres Foto hängt
   */
  async getPersonIdsWithPhoto(ids: readonly number[]): Promise<number[]> {
    return (await this.loadStammdatenWithPhoto(ids)).map((entry) => entry.id);
  }

  /**
   * Liest die gespeicherten Fotos mehrerer Schüler in einem Batch-Aufruf
   * (für den Bearbeiten-Modus: vorhandene Fotos der Liste nachbearbeiten).
   *
   * @param ids - Schüler-IDs
   * @returns Zuordnung Schüler-ID -> Base64-JPG; Schüler ohne Foto fehlen in der Map
   * @remarks Nur mit einer überschaubaren (gefilterten) Auswahl aufrufen, damit
   *          nicht die ganze Schule im Speicher landet.
   */
  async getFotos(ids: readonly number[]): Promise<Map<number, string>> {
    const bilder = new Map<number, string>();
    for (const entry of await this.loadStammdatenWithPhoto(ids)) {
      bilder.set(entry.id, entry.foto);
    }
    return bilder;
  }

  /**
   * Speichert oder löscht das Foto eines einzelnen Schülers
   * (Einzelspeicherung im Webcam-Modus, Kontextmenü „Vorhandenes Foto löschen“).
   *
   * @param patch - Schüler-ID und neues Foto (`null` löscht das Foto)
   */
  async patchFoto(patch: PersonFotoPatch): Promise<void> {
    await this.client().send(OPS.schuelerStammdatenAendern, { idSchueler: patch.id }, toBody(patch));
  }

  /**
   * Speichert die Fotos mehrerer Schüler in einem Batch-Aufruf
   * („In Datenbank übertragen“).
   *
   * @param patches - je Schüler ein Foto-Patch
   * @remarks Teilweise Erfolge gibt es nicht. Laut Spezifikation antwortet der
   *          Server mit `200` und den Stammdaten, ältere Stände mit `204`;
   *          `send` wertet nur den 2xx-Status.
   */
  async patchFotosBatch(patches: readonly PersonFotoPatch[]): Promise<void> {
    await this.client().send(OPS.schuelerStammdatenAendernMehrere, {}, patches.map(toBody));
  }

  /** Holt die Stammdaten mehrerer Schüler gebündelt und behält die mit nicht leerem Foto. */
  private async loadStammdatenWithPhoto(ids: readonly number[]): Promise<StammdatenWithPhoto[]> {
    if (ids.length === 0) {
      return [];
    }
    const roh = await this.client().request(OPS.schuelerStammdatenMehrere, {}, guards.array, [...ids]);
    return stammdatenListe(roh).filter(
      (entry): entry is StammdatenWithPhoto => photoOrNull(entry.foto) !== null
    );
  }
}
