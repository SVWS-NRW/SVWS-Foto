import { describe, it, expect } from 'vitest';
import { PersonPhotoFeedbackService } from './person-photo-feedback.service';

const service = new PersonPhotoFeedbackService();

describe('PersonPhotoFeedbackService', () => {
  it('benennt den Personenkreis', () => {
    expect(service.personNoun(false)).toBe('Schüler:innen');
    expect(service.personNoun(true)).toBe('Lehrkräfte');
  });

  it('nennt in der Rückfrage "Nachname, Vorname" oder niemanden', () => {
    expect(service.deletionName({ nachname: 'Beurlaubt', vorname: 'Bea' })).toBe('Beurlaubt, Bea');
    expect(service.deletionName(undefined)).toBeNull();
  });

  it('meldet einen vollständigen Löschlauf als Erfolg', () => {
    expect(service.deletion({ deleted: 3, errorMessage: null })).toEqual({
      severity: 'success',
      summary: '3 Foto(s) gelöscht',
      life: 4000,
    });
  });

  it('nennt beim Abbruch, wie viele Fotos schon gelöscht sind', () => {
    expect(service.deletion({ deleted: 2, errorMessage: 'Server weg' })).toEqual({
      severity: 'error',
      summary: '2 Foto(s) gelöscht, dann abgebrochen',
      detail: 'Server weg',
      life: 6000,
    });
  });

  it('meldet einen gelungenen Download', () => {
    expect(service.download(true, null, 'Beurlaubt')).toEqual({
      severity: 'success',
      summary: 'Foto von Beurlaubt gespeichert',
      life: 3000,
    });
  });

  it('warnt bei einem fehlgeschlagenen Download', () => {
    expect(service.download(false, 'Kein Zugriff', 'Beurlaubt')).toEqual({
      severity: 'warn',
      summary: 'Foto nicht gespeichert',
      detail: 'Kein Zugriff',
      life: 6000,
    });
  });

  it('schweigt, wenn die Dateiauswahl abgebrochen wurde', () => {
    expect(service.download(false, null, 'Beurlaubt')).toBeNull();
  });

  it('beschriftet die Lösch-Schaltfläche nach Anzahl', () => {
    expect(service.deleteFilteredTitle(0)).toBe(
      'In der aktuellen Filterung ist kein gespeichertes Foto vorhanden'
    );
    expect(service.deleteFilteredTitle(4)).toBe('Löscht die gespeicherten Fotos von 4 Personen');
  });
});
