import { describe, it, expect } from 'vitest';
import { PersonDropService } from './person-drop.service';

const service = new PersonDropService();

describe('PersonDropService', () => {
  it('ignoriert eine Ablage außerhalb einer Personenzeile', () => {
    expect(service.interpret({ idAttr: null, webcam: 'standbild', tileId: 'k1' })).toEqual({ kind: 'none' });
    expect(service.interpret({ idAttr: '', webcam: undefined, tileId: 'k1' })).toEqual({ kind: 'none' });
  });

  it('erkennt ein Webcam-Standbild und lässt es vor einer Kachel gelten', () => {
    expect(service.interpret({ idAttr: '7', webcam: 'standbild', tileId: 'k1' })).toEqual({
      kind: 'webcam',
      idPerson: 7,
    });
  });

  it('erkennt eine gezogene Kachel', () => {
    expect(service.interpret({ idAttr: '7', webcam: '', tileId: 'k1' })).toEqual({
      kind: 'tile',
      idPerson: 7,
      tileId: 'k1',
    });
  });

  it('ignoriert eine Ablage ohne bekannten Ziehinhalt', () => {
    expect(service.interpret({ idAttr: '7', webcam: '', tileId: '' })).toEqual({ kind: 'none' });
  });
});
