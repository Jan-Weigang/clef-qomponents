// Zweite Meinung: rechnet unser Kern dieselben Töne aus wie Tonal (https://github.com/tonaljs/tonal, MIT)?
// Geprüft wird jede Art auf jedem Grundton. Ohne „npm install“ in tests/ wird diese Datei übersprungen.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('./load')('core/analysis.js').analyse;

let T = null;
try { T = require('tonal'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
const skip = T ? false : 'Tonal fehlt, in tests/ einmal „npm install“ ausführen';

// Unser Zeichen für die Akkordart und der Name bei Tonal
const CHORDS = {
  '–': '', m: 'm', '°': 'dim', '+': 'aug', 7: '7', maj7: 'maj7', m7: 'm7', 'm(maj7)': 'mMaj7', 'm7♭5': 'm7b5', '°7': 'dim7',
  '+7': '7#5', '+maj7': 'maj7#5', sus2: 'sus2', sus4: 'sus4', '7sus4': '7sus4', 6: '6', m6: 'm6' };

const SCALES = {
  Dur: 'major', Moll: 'minor', 'harmonisch Moll': 'harmonic minor', 'melodisch Moll': 'melodic minor',
  'Dur-Pentatonik': 'major pentatonic', 'Moll-Pentatonik': 'minor pentatonic',
  Ionisch: 'ionian', Dorisch: 'dorian', Phrygisch: 'phrygian', Lydisch: 'lydian', Mixolydisch: 'mixolydian',
  Äolisch: 'aeolian', Lokrisch: 'locrian',
  'Lokrisch ♮6': 'locrian 6', 'Ionisch ♯5': 'ionian augmented', 'Dorisch ♯4': 'dorian #4',
  'Phrygisch-Dominant': 'phrygian dominant', 'Lydisch ♯2': 'lydian #9', Ultralokrisch: 'ultralocrian' };

// C bis H, jeweils ohne Vorzeichen, mit ♯ und mit ♭
const ROOTS = [...'CDEFGAH'].flatMap(l => [l, l + '♯', l === 'H' ? 'B♭' : l + '♭']);

// Deutsch und Englisch: H heißt bei Tonal B, B♭ heißt Bb
const toEnglish = n => n.replace('H', 'B').replace(/♯/g, '#').replace(/♭/g, 'b');
const toGerman = n => n.replace(/^B(?!b)/, 'H').replace(/#/g, '♯').replace(/b/g, '♭');

function compare(read, lookup) {
  const wrong = ROOTS.map(root => {
    const ours = read(root), theirs = lookup(toEnglish(root));
    assert.ok(theirs.length, 'Tonal kennt diesen Namen nicht');
    return [root, ours ? ours.toene.join(' ') : 'nicht erkannt', theirs.map(toGerman).join(' ')];
  }).filter(([, ours, theirs]) => ours !== theirs).map(([root, ours, theirs]) => `${root}: wir ${ours}, Tonal ${theirs}`);
  assert.deepEqual(wrong, []);
}

describe('Akkorde wie bei Tonal', { skip }, () => {
  Object.entries(CHORDS).forEach(([ours, theirs]) => test(ours === '–' ? 'Dur' : ours, () =>
    compare(root => A.akkord(root + ours.replace('–', '')), root => T.Chord.get(root + theirs).notes)));
});

describe('Tonleitern wie bei Tonal', { skip }, () => {
  Object.entries(SCALES).forEach(([ours, theirs]) => test(ours, () =>
    compare(root => A.leiter(root + ' ' + ours), root => T.Scale.get(root + ' ' + theirs).notes)));
});

// Kommt in analysis.js eine Art dazu, erinnert dieser Test daran, sie oben einzutragen
test('jede Akkordart und jeder Modus hat einen Vergleich', () => {
  const chords = A.AKKORDE.map(a => a[0].split(' ')[0]), modes = Object.values(A.FAMILIEN).flatMap(f => f.modi);
  assert.deepEqual(chords.filter(c => !(c in CHORDS)), []);
  assert.deepEqual(modes.map(m => m.replace('isch-M', 'isch M')).filter(m => !(m in SCALES)), []);
});
