// Die erfundenen Stammdaten des Mock-SVWS (Schüler, Lehrkräfte, Kataloge, Einwilligungen).

// --- Klassen, Schüler, Lehrkräfte ------------------------------------------------
export const KLASSEN = [
  { id: 1, kuerzel: '5a', beschreibung: 'Klasse 5a' },
  { id: 2, kuerzel: '5b', beschreibung: 'Klasse 5b' },
  { id: 3, kuerzel: '6a', beschreibung: 'Klasse 6a' },
];
export const JAHRGAENGE = [
  { id: 1, kuerzel: '05', bezeichnung: 'Jahrgang 5', istSichtbar: true },
  { id: 2, kuerzel: '06', bezeichnung: 'Jahrgang 6', istSichtbar: true },
];
export const KURSE = [
  { id: 1, kuerzel: 'KU-A', istSichtbar: true },
  { id: 2, kuerzel: 'MU-B', istSichtbar: true },
];
export const STATUS = [
  { id: 1, kuerzel: 'A', text: 'aktiv' },
  { id: 2, kuerzel: 'B', text: 'beurlaubt' },
  { id: 3, kuerzel: 'E', text: 'ehemalig' },
];

// [Nachname, Vorname, Geschlecht, Status] je Klasse; Schüler-IDs ab 101.
const NAMEN = [
  [
    ['Sonnenschein', 'Lia', 'w', 1],
    ['Waldmeister', 'Jonas', 'm', 1],
    ['Himbeere', 'Hanna', 'w', 1],
    ['Kastanie', 'Karl', 'm', 1],
    ['Beurlaubt', 'Bea', 'w', 2],
    ['Ehemalig', 'Erik', 'm', 3],
    ['Regenbogen', 'Rosa', 'w', 1],
    ['Pusteblume', 'Paul', 'm', 1],
    ['Wolkenstein', 'Wilma', 'w', 1],
    ['Tintenfass', 'Tom', 'm', 1],
  ],
  [
    ['Zimtstern', 'Zoe', 'w', 1],
    ['Marzipan', 'Moritz', 'm', 1],
    ['Löwenzahn', 'Lena', 'w', 1],
    ['Fliederbusch', 'Finn', 'm', 1],
    ['Seifenblase', 'Sina', 'w', 1],
    ['Kirschkern', 'Kai', 'm', 1],
    ['Mondschein', 'Mila', 'w', 1],
    ['Brombeere', 'Ben', 'm', 1],
    ['Glühwürmchen', 'Gil', 'd', 1],
    ['Schneeflocke', 'Selma', 'w', 1],
  ],
  [
    ['Pfefferminz', 'Pia', 'w', 1],
    ['Windrad', 'Wanja', 'm', 1],
    ['Honigkuchen', 'Hedi', 'w', 1],
    ['Butterblume', 'Bo', 'd', 1],
    ['Radiergummi', 'Rudi', 'm', 1],
    ['Eisbecher', 'Emma', 'w', 1],
    ['Knobelbecher', 'Knut', 'm', 1],
    ['Sternschnuppe', 'Stella', 'w', 1],
    ['Zuckerwatte', 'Zora', 'w', 1],
    ['Zwiebelturm', 'Zeno', 'm', 1],
  ],
];
// IDs der Schüler, an denen auf dem „Server“ bereits ein Foto hängt.
export const MIT_FOTO = new Set([101, 102, 104, 107, 108, 111, 113, 115, 117, 121, 123, 125, 126, 128]);
// IDs derer, die im Beispielordner für den Import liegen (alle ohne Server-Foto, aktiv).
export const IMPORTIERT = [103, 109, 110, 112, 114, 116, 118, 120, 122, 124, 127, 129];

export const schueler = NAMEN.flatMap((klasse, k) =>
  klasse.map(([nachname, vorname, geschlecht, status], i) => ({
    id: 101 + k * 10 + i,
    nachname,
    vorname,
    geschlecht,
    geburtsdatum: `${k === 2 ? 2013 : 2014 + (i % 2)}-${String(1 + ((i * 5 + k * 3) % 12)).padStart(2, '0')}-${String(3 + ((i * 7 + k) % 24)).padStart(2, '0')}`,
    idKlasse: k + 1,
    idJahrgang: k === 2 ? 2 : 1,
    jahrgang: k === 2 ? '06' : '05',
    status,
    kurse: i % 3 === 0 ? [1] : i % 3 === 1 ? [2] : [],
    klasse: KLASSEN[k].kuerzel,
  }))
);

export const lehrer = [
  ['FED', 'Federkiel', 'Frieda', 4],
  ['KRE', 'Kreidestaub', 'Karl', 3],
  ['LUP', 'Lupe', 'Lotte', 4],
  ['ZIR', 'Zirkel', 'Zacharias', 3],
  ['LIN', 'Lineal', 'Lea', 4],
  ['TAF', 'Tafelmeister', 'Tilo', 3],
  ['GLO', 'Globus', 'Gesine', 4],
  ['BUN', 'Bunsen', 'Britta', 4],
].map(([kuerzel, nachname, vorname, geschlecht], i) => ({
  id: 201 + i,
  kuerzel,
  nachname,
  vorname,
  geschlecht,
  geburtsdatum: `${1970 + i * 3}-0${1 + (i % 9)}-1${i % 9}`,
}));
export const LEHRER_MIT_FOTO = new Set([201, 202, 204, 206]);

// --- Einwilligungen, Benutzer, Schule ----------------------------------------------
export const ARTEN = [
  { id: 1, bezeichnung: 'Verwendung Foto', schluessel: 'FOTO_SCHUELER', idPersonTyp: 2 },
  {
    id: 2,
    bezeichnung: 'Veröffentlichung in der Schülerzeitung',
    schluessel: 'SCHUELERZEITUNG',
    idPersonTyp: 2,
  },
  { id: 3, bezeichnung: 'Nutzung der Lernplattform', schluessel: 'LERNPLATTFORM', idPersonTyp: 2 },
  { id: 4, bezeichnung: 'Verwendung Foto (Kollegium)', schluessel: 'FOTO_KOLLEGIUM', idPersonTyp: 1 },
  {
    id: 5,
    bezeichnung: 'Veröffentlichung auf der Schulwebseite',
    schluessel: 'WEBSEITE',
    idPersonTyp: 1,
  },
];
/** Verteilung: durch 7 teilbar = verweigert, durch 5 = nicht gefragt, sonst zugestimmt. */
export const schuelerEinwilligungen = Object.fromEntries(
  schueler.map((s) => [
    s.id,
    ARTEN.filter((a) => a.idPersonTyp === 2).map((a) => {
      const zahl = s.id + a.id;
      const verweigert = zahl % 7 === 0 || (a.id === 1 && s.id % 7 === 0);
      const offen = !verweigert && (zahl % 5 === 0 || s.nachname === 'Beurlaubt');
      return {
        idSchueler: s.id,
        idEinwilligungsart: a.id,
        status: !verweigert && !offen,
        abgefragt: !offen,
      };
    }),
  ])
);
export const lehrerEinwilligungen = Object.fromEntries(
  lehrer.map((l, i) => [
    l.id,
    ARTEN.filter((a) => a.idPersonTyp === 1).map((a) => ({
      idLehrer: l.id,
      idEinwilligungsart: a.id,
      istZugestimmt: i !== 3 && i !== 6,
      istAbgefragt: i !== 6,
    })),
  ])
);
export const kompetenzgruppen = [
  { id: 1, bezeichnung: 'Schüler Individualdaten' },
  { id: 2, bezeichnung: 'Lehrerdaten' },
  { id: 3, bezeichnung: 'Schule Stammdaten' },
];
export const kompetenzen = [
  { id: 11, gruppe_id: 1, bezeichnung: 'Anzeigen' },
  { id: 12, gruppe_id: 1, bezeichnung: 'Ändern' }, // SCHUELER_INDIVIDUALDATEN_AENDERN
  { id: 21, gruppe_id: 2, bezeichnung: 'Anzeigen' },
  { id: 22, gruppe_id: 2, bezeichnung: 'Ändern' }, // LEHRERDATEN_AENDERN
  { id: 31, gruppe_id: 3, bezeichnung: 'Anzeigen' },
];
export const benutzer = {
  id: 1,
  anzeigename: 'Demo Benutzer',
  istAdmin: false,
  kompetenzen: [11, 12, 21, 22, 31],
};
export const schule = {
  bezeichnung1: 'Fantasie-Gesamtschule Musterstadt',
  schulNr: 999001,
  idSchuljahresabschnitt: 2,
  abschnitte: [
    { id: 1, schuljahr: 2025, abschnitt: 2 },
    { id: 2, schuljahr: 2026, abschnitt: 1 },
  ],
};
