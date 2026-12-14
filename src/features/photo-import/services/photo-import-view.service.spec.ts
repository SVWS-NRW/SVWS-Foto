import { describe, it, expect } from 'vitest';
import { PhotoImportViewService } from './photo-import-view.service';

const view = new PhotoImportViewService();

describe('PhotoImportViewService', () => {
  it('zeigt die Webcam nur im Import-Modus mit Untermodus Webcam', () => {
    expect(view.isWebcamView(false, 'webcam')).toBe(true);
    expect(view.isWebcamView(true, 'webcam')).toBe(false);
    expect(view.isWebcamView(false, 'manual')).toBe(false);
  });

  it('erkennt einen Arbeitsstand an Zuordnungen, Bearbeitungen oder Entkopplungen', () => {
    expect(view.hasWorkingState(0, 0, 0)).toBe(false);
    expect(view.hasWorkingState(1, 0, 0)).toBe(true);
    expect(view.hasWorkingState(0, 1, 0)).toBe(true);
    expect(view.hasWorkingState(0, 0, 1)).toBe(true);
  });

  it('leert nach einem Filterwechsel nur geladene Fotos im Bearbeiten-Modus', () => {
    expect(view.clearsOnFilterChange(true, 3)).toBe(true);
    expect(view.clearsOnFilterChange(true, 0)).toBe(false);
    expect(view.clearsOnFilterChange(false, 3)).toBe(false);
  });

  it('zählt die Zeilen mit Foto', () => {
    expect(view.countWithFoto([{ hasFoto: true }, { hasFoto: false }, { hasFoto: true }])).toBe(2);
  });

  it('meldet ein vollständiges Speichern als Erfolg', () => {
    expect(view.saveToast({ saved: 3, errors: new Map() })).toEqual({
      severity: 'success',
      summary: '3 Foto(s) gespeichert',
      detail: undefined,
      life: 4000,
    });
  });

  it('meldet Übersprungenes als Warnung', () => {
    expect(view.saveToast({ saved: 2, errors: new Map([['a.jpg', 'x']]) })).toMatchObject({
      severity: 'warn',
      detail: '1 übersprungen',
    });
  });

  it('fasst einen Stapellauf zusammen', () => {
    const toast = view.batchToast({
      uprighted: 1,
      uprightUnknown: 2,
      cropped: 3,
      withoutFace: 4,
      errors: new Map([['a.jpg', 'x']]),
    });

    expect(toast.summary).toBe('1 aufgerichtet, 3 zugeschnitten');
    expect(toast.detail).toBe('4 ohne Gesicht · 2 Richtung unklar · 1 Fehler');
  });
});
