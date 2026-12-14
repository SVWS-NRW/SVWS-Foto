import { describe, expect, it } from 'vitest';
import { defaultOptions } from 'primevue/config';
import { PRIMEVUE_LOCALE_DE } from './primevue-locale-de';

/** Pfade aller Schlüssel der Vorgabe, die in `ist` fehlen. */
function fehlend(soll: object, ist: object, pfad = ''): string[] {
  return Object.entries(soll).flatMap(([name, wert]) => {
    const gegen = (ist as Record<string, unknown>)[name];
    if (gegen === undefined) {
      return [pfad + name];
    }
    return typeof wert === 'object' && wert !== null && !Array.isArray(wert)
      ? fehlend(wert, gegen as object, `${pfad}${name}.`)
      : [];
  });
}

describe('PRIMEVUE_LOCALE_DE', () => {
  it('übersetzt die Texte der Mehrfachauswahl und der leeren Listen', () => {
    expect(PRIMEVUE_LOCALE_DE.selectionMessage).toBe('{0} ausgewählt');
    expect(PRIMEVUE_LOCALE_DE.emptyFilterMessage).toBe('Keine Treffer');
    expect(PRIMEVUE_LOCALE_DE.emptyMessage).toBe('Keine Einträge');
    expect(PRIMEVUE_LOCALE_DE.aria?.close).toBe('Schließen');
    expect(PRIMEVUE_LOCALE_DE.accept).toBe('Ja');
    expect(PRIMEVUE_LOCALE_DE.reject).toBe('Nein');
  });

  it('nennt Wochentage und Monate deutsch, die Woche beginnt am Montag', () => {
    expect(PRIMEVUE_LOCALE_DE.dayNames?.[1]).toBe('Montag');
    expect(PRIMEVUE_LOCALE_DE.monthNames?.[2]).toBe('März');
    expect(PRIMEVUE_LOCALE_DE.firstDayOfWeek).toBe(1);
    expect(PRIMEVUE_LOCALE_DE.dateFormat).toBe('dd.mm.yy');
  });

  it('lässt keinen Schlüssel der englischen Vorgabe unübersetzt', () => {
    expect(fehlend(defaultOptions.locale ?? {}, PRIMEVUE_LOCALE_DE)).toEqual([]);
  });

  it('ersetzt die englischen Meldungstexte', () => {
    expect(JSON.stringify(PRIMEVUE_LOCALE_DE.aria)).not.toBe(JSON.stringify(defaultOptions.locale?.aria));
    expect(PRIMEVUE_LOCALE_DE.selectionMessage).not.toContain('items');
  });
});
