import { normalizeDate } from '@/shared/utils/normalize-date';
import type { MetaXmlEintrag } from '../types/photo-import.types';

/** Ergebnis des Parsens einer `meta.xml`. */
export interface MetaXmlParseResult {
  readonly entries: readonly MetaXmlEintrag[];
  /** Anzahl Datensätze, denen ein Pflichtfeld (Name, Vorname, Datei) fehlte. */
  readonly incomplete: number;
}

/**
 * Feldnamen, unter denen Fotografen-CDs dieselbe Information ablegen.
 * Der Vergleich ist klein geschrieben und ignoriert Namensraum-Präfixe.
 */
const FELD_ALIASE = {
  nachname: ['nachname', 'name', 'lastname', 'surname', 'familyname'],
  vorname: ['vorname', 'firstname', 'givenname', 'forename'],
  geburtsdatum: ['geburtsdatum', 'gebdatum', 'birthday', 'birthdate', 'dateofbirth', 'dob'],
  dateiname: [
    'dateiname',
    'datei',
    'filename',
    'filepath',
    'file',
    'pfad',
    'path',
    'image',
    'bild',
    'picture',
  ],
} as const;

type FeldName = keyof typeof FELD_ALIASE;

/**
 * Parst die `meta.xml` einer Fotografen-CD in Personendatensätze
 * (Nachname + Vorname + Geburtsdatum + Dateiname).
 *
 * @remarks Es existiert keine verbindliche Spezifikation dieses Formats. Der
 *          Parser sucht deshalb strukturunabhängig nach Elementen, die die
 *          benötigten Felder als Kindelemente oder Attribute tragen, und
 *          akzeptiert die gängigen deutschen und englischen Feldnamen
 *          (siehe {@link FELD_ALIASE}).
 */
export class MetaXmlParserService {
  constructor(private readonly parser: DOMParser = new DOMParser()) {}

  /**
   * Liest alle Personendatensätze aus dem XML-Inhalt.
   *
   * @param content - vollständiger Inhalt der `meta.xml`
   * @returns gefundene Einträge sowie die Anzahl unvollständiger Datensätze
   * @throws {SyntaxError} wenn der Inhalt kein wohlgeformtes XML ist
   */
  parse(content: string): MetaXmlParseResult {
    const document = this.parser.parseFromString(content, 'application/xml');
    if (document.querySelector('parsererror') !== null) {
      throw new SyntaxError('Die Datei meta.xml ist kein wohlgeformtes XML.');
    }

    const entries: MetaXmlEintrag[] = [];
    let incomplete = 0;

    for (const candidate of this.findDatensatzElemente(document)) {
      const entry = this.toEintrag(candidate);
      if (entry === null) {
        incomplete += 1;
        continue;
      }
      entries.push(entry);
    }
    return { entries, incomplete };
  }

  /**
   * Ein Datensatz ist jedes Element, das mindestens einen Nachnamen und einen
   * Dateinamen beisteuert — unabhängig davon, wie der Wurzelknoten heißt.
   */
  private findDatensatzElemente(document: Document): Element[] {
    const all = Array.from(document.getElementsByTagName('*'));
    return all.filter(
      (element) => this.readFeld(element, 'nachname') !== null && this.readFeld(element, 'dateiname') !== null
    );
  }

  private toEintrag(element: Element): MetaXmlEintrag | null {
    const nachname = this.readFeld(element, 'nachname');
    const vorname = this.readFeld(element, 'vorname');
    const dateiname = this.readFeld(element, 'dateiname');
    if (nachname === null || vorname === null || dateiname === null) {
      return null;
    }
    const geburtsdatum = this.readFeld(element, 'geburtsdatum');
    return {
      nachname,
      vorname,
      dateiname,
      geburtsdatum: geburtsdatum === null ? null : normalizeDate(geburtsdatum),
    };
  }

  /** Sucht ein Feld zuerst als direktes Kindelement, danach als Attribut. */
  private readFeld(element: Element, feld: FeldName): string | null {
    const aliase: readonly string[] = FELD_ALIASE[feld];

    for (const kind of Array.from(element.children)) {
      if (aliase.includes(this.lokalerName(kind.tagName)) && this.hasText(kind)) {
        return kind.textContent?.trim() ?? null;
      }
    }
    for (const attribut of Array.from(element.attributes)) {
      if (aliase.includes(this.lokalerName(attribut.name)) && attribut.value.trim() !== '') {
        return attribut.value.trim();
      }
    }
    return null;
  }

  private hasText(element: Element): boolean {
    return (element.textContent ?? '').trim() !== '';
  }

  private lokalerName(name: string): string {
    return (name.split(':').pop() ?? name).toLowerCase();
  }
}
