// Typische Akkorde zu einer Melodie, core/typical-chords.js
const { test } = require('node:test'), assert = require('node:assert/strict');
const Q = require('./load')('core/analysis.js', 'core/numerals.js', 'core/typical-chords.js');

// „E G | H“: Töne in gleich langen Werten, ein Takt je Strich. – ist ein Takt ohne Töne
const bars = text => text.split('|').map(b => {
  const names = b.trim().split(' ').filter(n => n !== '–');
  return names.map((name, i) => ({ name, t: i / names.length, d: 1 / names.length }));
});
const solve = (melody, key, numerals) => {
  const scale = Q.stufen.leiter(key);
  return Q.typischeAkkorde(bars(melody), numerals.split(' ').map(s => Q.stufen.akkord(s, scale)))
    .map(a => (a ? a.stufe : '–')).join(' ');
};
const MAJOR = 'I ii iii IV V vi vii°', MINOR = 'i ii° ♭III iv v V ♭VI ♭VII';

test('Jeder Takt bekommt den Akkord, in dem seine Töne liegen', () => {
  assert.equal(solve('C E G | F A C | G H D | C G E', 'C-Dur', MAJOR), 'I IV V I');
  assert.equal(solve('E G H | A C E | H D♯ F♯ | E H G', 'E-Moll', MINOR), 'i iv V i');
});
test('Lässt die Melodie mehrere Akkorde zu, beginnt und schließt die Folge auf der Tonika', () =>
  assert.equal(solve('E | H D | E', 'C-Dur', MAJOR), 'I V I'));
test('Lange Töne zählen mehr als kurze', () => {
  const key = Q.stufen.leiter('C-Dur'), offer = ['IV', 'V'].map(s => Q.stufen.akkord(s, key));
  const bar = [{ name: 'H', t: 0, d: 0.125 }, { name: 'A', t: 0.125, d: 0.875 }];
  assert.equal(Q.typischeAkkorde([bar], offer)[0].stufe, 'IV');
});
test('Takte ohne Töne bleiben leer, auch am Anfang', () =>
  assert.equal(solve('– | C E G | – | G H D | C', 'C-Dur', MAJOR), '– I – V I'));
test('Nur angebotene Akkorde kommen vor', () =>
  assert.equal(solve('C E G | F A C | C E G', 'C-Dur', 'I vi'), 'I vi I'));
test('Ohne Melodie oder ohne Angebot gibt es keine Akkorde', () => {
  assert.deepEqual([...Q.typischeAkkorde([[], []], [])], [null, null]);
  assert.deepEqual([...Q.typischeAkkorde(bars('C | G'), [])], [null, null]);
});
