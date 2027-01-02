const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('./load')('core/analysis.js').analyse;

// Je Zeile ein Test: [Eingabe, erwarteter Name, erwartete Töne]. Ohne Name und Töne: muss unbekannt sein
function names(read, rows) {
  rows.forEach(([input, name, notes]) =>
    test(`„${input}“ ${name ? 'ist ' + name : 'ist unbekannt'}`, () => {
      const r = read(input);
      if (!name) return assert.equal(r, null);
      assert.ok(r, 'nicht erkannt');
      assert.equal(r.name, name);
      assert.equal(r.toene.join(' '), notes);
    }),
  );
}

describe('leiter: Tonleitern nach Namen', () => {
  describe('Dur und Moll', () =>
    names(A.leiter, [
      ['C-Dur', 'C-Dur', 'C D E F G A H'],
      ['G-Dur', 'G-Dur', 'G A H C D E F♯'],
      ['F-Dur', 'F-Dur', 'F G A B♭ C D E'],
      ['H-Dur', 'H-Dur', 'H C♯ D♯ E F♯ G♯ A♯'],
      ['G♭-Dur', 'G♭-Dur', 'G♭ A♭ B♭ C♭ D♭ E♭ F'],
      ['A-Moll', 'A-Moll', 'A H C D E F G'],
      ['E-Moll', 'E-Moll', 'E F♯ G A H C D'],
      ['C-Moll', 'C-Moll', 'C D E♭ F G A♭ B♭'],
      ['A natürlich Moll', 'A-Moll', 'A H C D E F G'],
    ]));

  describe('Schreibweisen des Grundtons', () =>
    names(A.leiter, [
      ['fis-moll', 'F♯-Moll', 'F♯ G♯ A H C♯ D E'],
      ['F#-Moll', 'F♯-Moll', 'F♯ G♯ A H C♯ D E'],
      ['F♯-Moll', 'F♯-Moll', 'F♯ G♯ A H C♯ D E'],
      ['Es-Dur', 'E♭-Dur', 'E♭ F G A♭ B♭ C D'],
      ['Eb-Dur', 'E♭-Dur', 'E♭ F G A♭ B♭ C D'],
      ['As-Dur', 'A♭-Dur', 'A♭ B♭ C D♭ E♭ F G'],
      ['B-Dur', 'B♭-Dur', 'B♭ C D E♭ F G A'],
      ['Bb-Dur', 'B♭-Dur', 'B♭ C D E♭ F G A'],
      ['b-moll', 'B♭-Moll', 'B♭ C D♭ E♭ F G♭ A♭'],
      ['h-moll', 'H-Moll', 'H C♯ D E F♯ G A'],
      ['  E   Moll', 'E-Moll', 'E F♯ G A H C D'],
    ]));

  describe('harmonisch, melodisch, Pentatonik', () =>
    names(A.leiter, [
      ['A harmonisch Moll', 'A-harmonisch Moll', 'A H C D E F G♯'],
      ['A-harmonisch Moll', 'A-harmonisch Moll', 'A H C D E F G♯'],
      ['F♯ harmonisch Moll', 'F♯-harmonisch Moll', 'F♯ G♯ A H C♯ D E♯'],
      ['C melodisch Moll', 'C-melodisch Moll', 'C D E♭ F G A H'],
      ['C-Dur-Pentatonik', 'C-Dur-Pentatonik', 'C D E G A'],
      ['A-Moll-Pentatonik', 'A-Moll-Pentatonik', 'A C D E G'],
    ]));

  // Alle sieben Kirchentonarten ab D, damit jede andere Vorzeichen hat
  describe('Kirchentonarten', () =>
    names(A.leiter, [
      ['D-Ionisch', 'D-Ionisch', 'D E F♯ G A H C♯'],
      ['D-Dorisch', 'D-Dorisch', 'D E F G A H C'],
      ['D-Phrygisch', 'D-Phrygisch', 'D E♭ F G A B♭ C'],
      ['D-Lydisch', 'D-Lydisch', 'D E F♯ G♯ A H C♯'],
      ['D-Mixolydisch', 'D-Mixolydisch', 'D E F♯ G A H C'],
      ['D-Äolisch', 'D-Äolisch', 'D E F G A B♭ C'],
      ['D-Lokrisch', 'D-Lokrisch', 'D E♭ F G A♭ B♭ C'],
      ['e-mixolydisch', 'E-Mixolydisch', 'E F♯ G♯ A H C♯ D'],
    ]));

  // Modi von A harmonisch Moll: immer dieselben sieben Töne, jeder ab einer anderen Stufe
  describe('Modi der harmonischen Molltonleiter', () =>
    names(A.leiter, [
      ['H-Lokrisch ♮6', 'H-Lokrisch ♮6', 'H C D E F G♯ A'],
      ['C-Ionisch ♯5', 'C-Ionisch ♯5', 'C D E F G♯ A H'],
      ['D-Dorisch ♯4', 'D-Dorisch ♯4', 'D E F G♯ A H C'],
      ['E-Phrygisch-Dominant', 'E-Phrygisch-Dominant', 'E F G♯ A H C D'],
      ['F-Lydisch ♯2', 'F-Lydisch ♯2', 'F G♯ A H C D E'],
      ['G♯-Ultralokrisch', 'G♯-Ultralokrisch', 'G♯ A H C D E F'],
    ]));

  describe('Unbekanntes', () => names(A.leiter, [[''], ['E'], ['X-Dur'], ['E-Quatsch'], ['Cs-Dur']]));
});

describe('akkord: Akkorde nach Namen', () => {
  describe('Dreiklänge', () =>
    names(A.akkord, [
      ['C', 'C', 'C E G'],
      ['Em', 'Em', 'E G H'],
      ['H', 'H', 'H D♯ F♯'],
      ['Hm', 'Hm', 'H D F♯'],
      ['H°', 'H°', 'H D F'],
      ['Ho', 'H°', 'H D F'],
      ['Hdim', 'H°', 'H D F'],
      ['G+', 'G+', 'G H D♯'],
      ['Gaug', 'G+', 'G H D♯'],
    ]));

  describe('Schreibweisen des Grundtons', () =>
    names(A.akkord, [
      ['Fism', 'F♯m', 'F♯ A C♯'],
      ['F#m', 'F♯m', 'F♯ A C♯'],
      ['F♯m', 'F♯m', 'F♯ A C♯'],
      ['Es', 'E♭', 'E♭ G B♭'],
      ['As', 'A♭', 'A♭ C E♭'],
      ['B', 'B♭', 'B♭ D F'],
      ['Bb', 'B♭', 'B♭ D F'],
      ['Bm', 'B♭m', 'B♭ D♭ F'],
      ['E-Moll', 'Em', 'E G H'],
      ['e-moll', 'Em', 'E G H'],
      ['Fis-Dur', 'F♯', 'F♯ A♯ C♯'],
    ]));

  // Aus den Tönen zurück zum Namen, auch aus Umkehrungen und mit verdoppelten Tönen
  describe('Akkord aus Tönen bestimmen', () =>
    [
      ['E G C', 'C', '', [4, 3]],
      ['G E H E', 'E', 'm', [3, 4]],
      ['F H D', 'H', '°', [3, 3]],
      ['C E G♯', 'C', '+', [4, 4]],
      ['C D F♯ A', 'D', '7', [4, 3, 3]],
      ['A C E G♯', 'A', 'm(maj7)', [3, 4, 4]],
      ['A H D F', 'H', 'm7♭5', [3, 3, 4]],
      ['B♭ D F', 'B♭', '', [4, 3]],
    ].forEach(([tones, root, suffix, steps]) =>
      test(tones, () => {
        const a = A.bestimme(tones.split(' '));
        assert.deepEqual([a.grund, a.zusatz, [...a.schritte]], [root, suffix, steps]);
      }),
    ));
  test('nicht in Terzen: kein Akkord', () => assert.equal(A.bestimme(['C', 'D', 'G']), null));

  describe('Vier- und Vorhaltsklänge', () =>
    names(A.akkord, [
      ['D7', 'D7', 'D F♯ A C'],
      ['Cmaj7', 'Cmaj7', 'C E G H'],
      ['Cj7', 'Cmaj7', 'C E G H'],
      ['Am7', 'Am7', 'A C E G'],
      ['Hø', 'Hm7♭5', 'H D F A'],
      ['Hm7b5', 'Hm7♭5', 'H D F A'],
      ['H°7', 'H°7', 'H D F A♭'],
      ['Hdim7', 'H°7', 'H D F A♭'],
      ['Dsus2', 'Dsus2', 'D E A'],
      ['Dsus4', 'Dsus4', 'D G A'],
      // „Es“ und „As“ dürfen hier nicht als E♭ und A♭ gelesen werden
      ['Esus4', 'Esus4', 'E A H'],
      ['Asus2', 'Asus2', 'A H E'],
      ['C6', 'C6', 'C E G A'],
      ['Am6', 'Am6', 'A C E F♯'],
    ]));

  describe('Unbekanntes', () => names(A.akkord, [[''], ['X'], ['Cquatsch'], ['em']]));

  test('nennt Art, Halbtöne und Stufen', () => {
    const r = A.akkord('Dsus4');
    assert.equal(r.art, 'sus4');
    assert.deepEqual(r.halb, [0, 5, 7]);
    assert.deepEqual(r.stufen, [0, 3, 4]);
    assert.equal(A.akkord('H°').art, 'vermindert');
  });
});

describe('skala: Leiter aus Grundton und Art', () => {
  [
    ['E', 'moll', 'E F♯ G A H C D'],
    ['B♭', 'dur', 'B♭ C D E♭ F G A'],
    ['A', 'harmonisch-moll', 'A H C D E F G♯'],
  ].forEach(([root, kind, notes]) =>
    test(`${root}, ${kind}`, () => assert.equal(A.skala(root, kind).join(' '), notes)),
  );
});

describe('hoehe und name', () => {
  [
    ['C', 0],
    ['F♯', 6],
    ['F#', 6],
    ['H', 11],
    ['B♭', 10],
    ['Bb', 10],
    ['C♭', 11],
    ['H♯', 0],
    ['F♯♯', 7],
    ['A♭♭', 7],
  ].forEach(([note, pitch]) => test(`hoehe ${note} = ${pitch}`, () => assert.equal(A.hoehe(note), pitch)));
  test('H mit einem ♭ heißt B♭', () => {
    assert.equal(A.name('H', -1), 'B♭');
    assert.equal(A.name('H', -2), 'B♭♭');
    assert.equal(A.name('H', 0), 'H');
    assert.equal(A.name('F', 1), 'F♯');
  });
});

describe('Intervalle', () => {
  // [Stufe ab 0, Halbtonschritte, Größe, Name der Stufe]
  [
    [0, 0, 'reine', 'Prime'],
    [1, 1, 'kleine', 'Sekunde'],
    [1, 2, 'große', 'Sekunde'],
    [1, 3, 'überm.', 'Sekunde'],
    [2, 3, 'kleine', 'Terz'],
    [2, 4, 'große', 'Terz'],
    [3, 5, 'reine', 'Quarte'],
    [3, 6, 'überm.', 'Quarte'],
    [4, 6, 'verm.', 'Quinte'],
    [4, 7, 'reine', 'Quinte'],
    [5, 8, 'kleine', 'Sexte'],
    [5, 9, 'große', 'Sexte'],
    [6, 9, 'verm.', 'Septime'],
    [6, 10, 'kleine', 'Septime'],
    [6, 11, 'große', 'Septime'],
    [7, 12, 'reine', 'Oktave'],
  ].forEach(([step, half, size, name]) =>
    test(`${half} Halbtonschritte als ${name}: ${size}`, () => {
      assert.equal(A.groesse(step, half), size);
      assert.equal(A.STUFEN[step], name);
    }),
  );
  for (const [step, half, name, near, at] of [
    [4, 5, 'doppelt verminderte', 'verm.', 6], // H♯ – F
    [4, 4, 'dreifach verminderte', 'verm.', 6], // H♯ – F♭
    [3, 8, 'dreifach übermäßige', 'überm.', 6], // F♭ – H♯
    [0, 2, 'doppelt übermäßige', 'überm.', 1], // C♭ – C♯
    [2, 1, 'doppelt verminderte', 'verm.', 2], // D♯ – F♭
  ])
    test(`${half} HTS bei Stufe ${step + 1}: ${name}`, () =>
      assert.deepEqual({ ...A.mehrfach(step, half) }, { name: name, nah: near, h: at }));
  test('mehrfach() ist null, wenn es eine einfache Größe gibt', () => assert.equal(A.mehrfach(4, 7), null));
  test('unmögliche Größe ist leer', () => assert.equal(A.groesse(2, 7), ''));

  // [erster Ton, zweiter Ton, Stufe ab 0, Halbtonschritte, Größe]
  [
    ['C4', 'A4', 5, 9, 'große'],
    ['A4', 'C4', 5, 9, 'große'],
    ['F4', 'H4', 3, 6, 'überm.'],
    ['H4', 'F5', 4, 6, 'verm.'],
    ['G4', 'B♭4', 2, 3, 'kleine'],
    ['D4', 'E♯4', 1, 3, 'überm.'],
    ['H3', 'C4', 1, 1, 'kleine'],
    ['C4', 'D5', 8, 14, ''],
  ].forEach(([a, b, st, h, art]) =>
    test(`abstand ${a} – ${b}`, () => assert.deepEqual(A.abstand(note(a), note(b)), { st, h, art })),
  );
});

// Ein Ton, wie score.js ihn liefert: 'F♯4', danach wahlweise Einsatz und Dauer in ganzen Noten
function note(text, t = 0, d = 0.25) {
  const name = text.slice(0, -1),
    oktave = +text.slice(-1);
  const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 11 }[name[0]];
  const shift = (name.match(/♯/g) || []).length - (name.match(/♭/g) || []).length;
  return { name, oktave, m: 12 * (oktave + 1) + step + shift, t, d };
}
const melody = text => text.split(' ').map((n, i) => note(n, i / 4));

describe('tonarten: Vorschlag aus einer Melodie', () => {
  // Nur der erste Platz zählt, nicht die Punkte dahinter. So lässt sich die Gewichtung ändern. [Melodie, Vorzeichen, Tonart]
  [
    ['G4 A4 H4 C5 D5 E5 F♯5 G5', 1, 'G-Dur'],
    ['E4 F♯4 G4 A4 H4 C5 D5 E5', 1, 'E-Moll'],
    ['A4 H4 C5 D5 E5 F4 G♯4 A4', 0, 'A-harmonisch Moll'],
    ['F♯4 G♯4 A♯4 H4 C♯5 D♯5 E♯5 F♯5', 6, 'F♯-Dur'],
    ['G♭4 A♭4 B♭4 C♭5 D♭5 E♭5 F5 G♭5', -6, 'G♭-Dur'],
  ].forEach(([notes, signs, key]) =>
    test(`${notes} ist ${key}`, () => assert.equal(A.tonarten(melody(notes), signs)[0].name, key)),
  );

  test('nennt leiterfremde und fehlende Töne', () => {
    const k = A.tonarten(melody('C4 D4 E4 F♯4 G4 A4 C4'), 0).find(x => x.name === 'C-Dur');
    assert.deepEqual(k.fremd, ['F♯']);
    assert.deepEqual(k.fehlt, ['F', 'H']);
  });
  test('jede klingende Tonart kommt nur einmal vor', () => {
    const keys = A.tonarten(melody('C4 E4 G4'), 0).map(k => k.art + A.hoehe(k.leiter[0]));
    assert.equal(new Set(keys).size, 36); // 12 Grundtöne mal Dur, Moll, harmonisch Moll
    assert.equal(keys.length, 36);
  });
  test('Pausen und Schläge zählen nicht', () => {
    const rest = { pause: true, t: 2, d: 1 },
      beat = { schlag: true, t: 3, d: 1 };
    assert.deepEqual(A.tonarten([rest, beat], 0), []);
    assert.equal(A.tonarten([...melody('G4 A4 H4 C5 D5 E5 F♯5 G5'), rest, beat], 1)[0].name, 'G-Dur');
  });
});
