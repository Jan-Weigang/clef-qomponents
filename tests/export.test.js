// Akkordsymbole für MusicXML, core/export.js
const { test } = require('node:test'), assert = require('node:assert/strict');
const Q = require('./load')('core/analysis.js', 'core/export.js');
const symbol = name => Q.ausgabe.symbol(name);

test('Akkordsymbol: Grundton, Vorzeichen und Art', () => {
  assert.deepEqual(symbol('D'), { root: ['D', 0], kind: 'major', bass: null });
  assert.deepEqual(symbol('F♯m'), { root: ['F', 1], kind: 'minor', bass: null });
  assert.equal(symbol('C♯°').kind, 'diminished');
  assert.equal(symbol('C+').kind, 'augmented');
});
test('Akkordsymbol: H heißt in MusicXML B, B♭ behält sein ♭', () => {
  assert.deepEqual(symbol('Hm').root, ['B', 0]);
  assert.deepEqual(symbol('B♭').root, ['B', -1]);
});
test('Akkordsymbol: Basston nach dem Schrägstrich', () => {
  assert.deepEqual(symbol('H/D♯'), { root: ['B', 0], kind: 'major', bass: ['D', 1] });
  assert.deepEqual(symbol('E♭/B♭').bass, ['B', -1]);
});
test('Akkordsymbol: ohne Namen kein Symbol', () => assert.equal(symbol(''), null));
test('Akkordsymbol: Septakkorde und Sus-Akkorde', () =>
  [
    ['A7/C♯', 'dominant'], ['Dmaj7', 'major-seventh'], ['Em7', 'minor-seventh'], ['Am(maj7)', 'major-minor'],
    ['Hm7♭5', 'half-diminished'], ['A7sus4', 'suspended-fourth'], ['G♯°7', 'diminished-seventh'], ['Esus4', 'suspended-fourth'], ['Gsus2', 'suspended-second'],
  ].forEach(([name, kind]) => assert.equal(symbol(name).kind, kind, name)));
