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

test('weite Lage: Grundton, Quinte, Dezime', () =>
  assert.equal(chord('i', 'E-Moll', true)[4], '40 55 47'));

test('Merksatz beginnt dort, wo die Tonleiter im Satz liegt', () => {
  assert.equal(Q.merksatz([2, 2, 1, 2, 2, 2, 1]).join(' '), 'Gustav Gans hat ganz goldenes gelocktes Haar');
  assert.equal(Q.merksatz([2, 1, 2, 2, 1, 2, 2]).join(' '), 'gelocktes Haar Gustav Gans hat ganz goldenes');
  assert.equal(Q.merksatz([1, 1, 1, 1, 1, 1, 1]).length, 0);
});
