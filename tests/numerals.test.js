// Stufen lesen und Merksätze, core/numerals.js und core/mnemonic.js
const { test } = require('node:test'), assert = require('node:assert');
const Q = require('./load')('core/analysis.js', 'core/numerals.js', 'core/mnemonic.js');
const plain = x => JSON.parse(JSON.stringify(x));
const chord = (numeral, key, wide) => {
  const a = Q.stufen.akkord(numeral, Q.stufen.leiter(key), wide);
  return [a.stufe, a.name, a.eigen, plain(a.toene.map(t => t.name)).join(' '), plain(a.toene.map(t => t.m)).join(' ')];
};

// Zahlen zählen wie in Dur, in Moll also ♭III, ♭VI, ♭VII
[
  ['i', 'E-Moll', ['i', 'Em', true, 'E G H', '64 55 59']],
  ['♭VI', 'E-Moll', ['♭VI', 'C', true, 'C E G', '60 64 55']],
  ['bII', 'E-Moll', ['♭II', 'F', false, 'F A C', '65 57 60']],
  ['V', 'E-Moll', ['V', 'H', false, 'H D♯ F♯', '59 63 66']],
  ['viio', 'B-Dur', ['vii°', 'A°', true, 'A C E♭', '57 60 63']],
  ['III+', 'C-Dur', ['III+', 'E+', false, 'E G♯ H♯', '64 56 60']],
].forEach(([numeral, key, expected]) =>
  test(`${numeral} in ${key}`, () => assert.deepEqual(chord(numeral, key), expected)));

// Leitereigen: auf jedem Ton der Leiter zwei Terzen schichten
[
  ['C-Dur', 'I ii iii IV V vi vii°'],
  ['A-Moll', 'i ii° ♭III iv v ♭VI ♭VII'],
  ['B♭-Moll', 'i ii° ♭III iv v ♭VI ♭VII'],
  ['A-harmonisch Moll', 'i ii° ♭III+ iv V ♭VI vii°'],
  ['A-melodisch Moll', 'i ii ♭III+ IV V vi° vii°'],
  ['D-Dorisch', 'i ii ♭III IV v vi° ♭VII'],
  ['E-Phrygisch', 'i ♭II ♭III iv v° ♭VI ♭vii'],
  ['F-Lydisch', 'I II iii ♯iv° V vi vii'],
  ['G-Mixolydisch', 'I ii iii° IV v vi ♭VII'],
  ['H-Lokrisch', 'i° ♭II ♭iii iv ♭V ♭VI ♭vii'],
  ['C-Dur-Pentatonik', 'I vi'],
].forEach(([key, expected]) =>
  test(`leitereigen in ${key}`, () =>
    assert.equal(Q.stufen.eigene(Q.stufen.leiter(key)).map(a => a.stufe).join(' '), expected)));

test('gleicher Klang genügt nicht: f-Moll in A-harmonisch Moll ist leiterfremd', () => {
  assert.equal(chord('♭vi', 'A-harmonisch Moll')[2], false);
  assert.equal(chord('♭VI', 'A-harmonisch Moll')[2], true);
});

test('weite Lage: Grundton, Quinte, Dezime', () =>
  assert.equal(chord('i', 'E-Moll', true)[4], '40 55 47'));

test('Merksatz beginnt dort, wo die Tonleiter im Satz liegt', () => {
  assert.equal(Q.merksatz([2, 2, 1, 2, 2, 2, 1]).join(' '), 'Gustav Gans hat ganz goldenes gelocktes Haar');
  assert.equal(Q.merksatz([2, 1, 2, 2, 1, 2, 2]).join(' '), 'gelocktes Haar Gustav Gans hat ganz goldenes');
  assert.equal(Q.merksatz([1, 1, 1, 1, 1, 1, 1]).length, 0);
});

// Eingetragene Töne erkennen, von unten nach oben
const recognize = (notes, key) => {
  const a = Q.stufen.ausToenen(notes.split(' '), Q.stufen.leiter(key));
  return a && [a.stufe, a.name, a.eigen];
};
[
  ['E G H', 'E-Moll', ['i', 'Em', true]],
  ['C E A', 'E-Moll', ['iv', 'Am/C', true]],
  ['H D♯ F♯ H', 'E-Moll', ['V', 'H', false]],
  ['D♯ F♯ H', 'E-Moll', ['V', 'H/D♯', false]],
  ['F♯ A C', 'E-Moll', ['ii°', 'F♯°', true]],
  ['H D♯ F♯', 'B♭-Moll', ['♭II', 'H', false]],
  ['C E G♯', 'C-Dur', ['I+', 'C+', false]],
  ['F♯ A♯ C♯', 'C-Dur', ['♯IV', 'F♯', false]],
  ['G♭ B♭ D♭', 'C-Dur', ['♭V', 'G♭', false]],
  // Septakkorde
  ['A C♯ E G', 'D-Dur', ['V7', 'A7', true]],
  ['C♯ E G A', 'D-Dur', ['V7', 'A7/C♯', true]],
  ['E G H D', 'D-Dur', ['ii7', 'Em7', true]],
  ['D F♯ A C♯', 'D-Dur', ['Imaj7', 'Dmaj7', true]],
  ['D F♯ A C', 'D-Dur', ['I7', 'D7', false]],
  ['C♯ E G H', 'D-Dur', ['vii7♭5', 'C♯m7♭5', true]],
  ['G♯ H D F', 'A-harmonisch Moll', ['vii°7', 'G♯°7', true]],
  ['A C E G♯', 'A-harmonisch Moll', ['i(maj7)', 'Am(maj7)', true]],
  ['C E G♯ H', 'A-harmonisch Moll', ['♭III+maj7', 'C+maj7', true]],
  ['C E G A', 'C-Dur', ['vi7', 'Am7/C', true]],
  // Sus-Akkorde: Stufe immer groß, der tiefste Ton gilt als Grundton
  ['E A H', 'D-Dur', ['IIsus', 'Esus4', true]],
  ['E F♯ H', 'D-Dur', ['IIsus', 'Esus2', true]],
  ['G C D', 'D-Dur', ['IVsus', 'Gsus4', false]],
  ['G A D', 'D-Dur', ['IVsus', 'Gsus2', true]],
  ['D G A', 'D-Dur', ['Isus', 'Dsus4', true]],
  ['A D E G', 'D-Dur', ['V7sus', 'A7sus4', true]],
  ['G A D E', 'D-Dur', ['V7sus', 'A7sus4/G', true]],
  ['D G A C', 'D-Dur', ['I7sus', 'D7sus4', false]],
  ['A D G', 'D-Dur', ['Isus', 'Dsus4/A', true]],
].forEach(([notes, key, expected]) =>
  test(`${notes} in ${key}`, () => assert.deepEqual(recognize(notes, key), expected)));

test('jede leitereigene Stufe hin und zurück, in jeder Umkehrung', () =>
  ['C-Dur', 'E♭-Dur', 'E-Moll', 'G♯-Moll', 'A-harmonisch Moll', 'D-Dorisch', 'F-Lydisch', 'H-Lokrisch'].forEach(key => {
    const scale = Q.stufen.leiter(key);
    Q.stufen.eigene(scale).forEach(({ stufe }) => {
      const [a, b, c] = Q.stufen.akkord(stufe, scale).toene.map(t => t.name);
      [[a, b, c], [b, c, a], [c, a, b]].forEach(notes =>
        assert.equal(Q.stufen.ausToenen(notes, scale).stufe, stufe, `${notes} in ${key}`));
    });
  }));

test('kein Akkord: zu wenige Töne, falsch geschrieben, zu viele Töne', () =>
  ['E G', 'F G♯ C', 'E G H D F♯'].forEach(notes => assert.equal(recognize(notes, 'E-Moll'), null)));

test('art ist der Dreiklang im Akkord, zusatz gibt es nur über den Dreiklang hinaus', () =>
  [
    ['A C♯ E', 'dur', ''],
    ['E G H', 'moll', ''],
    ['A C♯ E G', 'dur', '7'],
    ['E G H D', 'moll', 'm7'],
    ['C♯ E G H', 'vermindert', 'm7♭5'],
    ['E A H', '', 'sus4'],
  ].forEach(([notes, art, zusatz]) => {
    const a = Q.stufen.ausToenen(notes.split(' '), Q.stufen.leiter('D-Dur'));
    assert.deepEqual([a.art, a.zusatz, a.dur], [art, zusatz, art === 'dur'], notes);
  }));
