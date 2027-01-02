// Akkordzeile in MusicXML, core/chord-staff.js. Braucht xmldom (npm install in tests/), sonst übersprungen
const { test: run } = require('node:test'), assert = require('node:assert/strict');
let xmldom;
try { xmldom = require('@xmldom/xmldom'); } catch {}
const test = (name, fn) => run(name, { skip: !xmldom && 'xmldom fehlt, in tests/ einmal npm install' }, fn);
const Q = require('./load')('core/helpers.js', 'core/analysis.js', 'core/numerals.js', 'core/voice-leading.js', 'core/export.js', 'core/chord-staff.js');
// Im Browser liest und schreibt der Browser selbst
const parse = text => new xmldom.DOMParser().parseFromString(text, 'application/xml');
Q.liesXml = parse;
Q.schreibXml = d => new xmldom.XMLSerializer().serializeToString(d);

const key = Q.stufen.leiter('E-Moll');
const chord = (s, wide) => (s === '–' ? null : Q.stufen.akkord(s, key, wide));
const all = (n, name) => [...n.getElementsByTagName(name)];
const text = (n, name) => all(n, name).map(x => x.textContent).join(' ');

// Takte [[Zähler, Nenner, Länge in Vierteln, mehr XML]], zwei Teile pro Viertel. Die Taktart steht nur da, wo sie wechselt
function piece(bars) {
  let last = '';
  return '<score-partwise><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1">' +
    bars.map(([beats, type, length, more = ''], i) => {
      const time = beats + '/' + type, change = time !== last;
      last = time;
      return `<measure number="${i + 1}">` +
        (change ? '<attributes>' + (i ? '' : '<divisions>2</divisions><key><fifths>1</fifths></key>') +
          `<time><beats>${beats}</beats><beat-type>${type}</beat-type></time></attributes>` : '') +
        `<note><pitch><step>E</step><octave>4</octave></pitch><duration>${length * 2}</duration></note>${more}</measure>`;
    }).join('') + '</part></score-partwise>';
}
// Die geschriebene Zeile: je Takt ein Element
function write(bars, chords, options) {
  const r = Q.akkordzeile(piece(bars), chords, options), d = parse(r.xml);
  return { bars: all(all(d, 'part')[1], 'measure'), teilung: r.teilung, doc: d };
}
// Noten als „E4 2“, weiterer Akkordton mit +, Pause als r, Bindebögen als ( und )
const notes = bar => all(bar, 'note').map(n =>
  (all(n, 'chord').length ? '+' : '') +
  (all(n, 'rest').length ? 'r' : text(n, 'step') + ({ 1: '♯', '-1': '♭' }[text(n, 'alter')] || '') + text(n, 'octave')) + ' ' + text(n, 'duration') +
  all(n, 'tie').map(t => ({ start: '(', stop: ')' })[t.getAttribute('type')]).join('')).join(', ');

test('Akkordzeile: Ein Akkord füllt den ganzen Takt, die Töne stehen von unten nach oben', () => {
  const { bars } = write([[4, 4, 4]], [chord('i'), null]);
  assert.equal(notes(bars[0]), 'G3 8, +B3 8, +E4 8');
  assert.equal(text(bars[0], 'type'), 'whole whole whole');
});
test('Akkordzeile: Das Stück selbst bleibt, die neue Zeile steht dahinter', () => {
  const { doc } = write([[4, 4, 4]], [chord('i'), null]);
  assert.equal(text(doc, 'part-name'), 'M Akkorde');
  assert.equal(notes(all(doc, 'part')[0]), 'E4 8');
  assert.equal(all(doc, 'part')[1].getAttribute('id'), all(doc, 'score-part')[1].getAttribute('id'));
});
test('Akkordzeile: H steht als B da, Vorzeichen als alter', () =>
  assert.equal(notes(write([[4, 4, 4]], [chord('V'), null]).bars[0]), 'B3 8, +D♯4 8, +F♯4 8'));
test('Akkordzeile: Takte ohne Akkord bekommen eine ganze Pause', () => {
  const { bars } = write([[3, 4, 3]], [null, null]);
  assert.equal(notes(bars[0]), 'r 6');
  assert.equal(all(bars[0], 'rest')[0].getAttribute('measure'), 'yes');
});
test('Akkordzeile: Zwei Akkorde teilen sich den Takt, der erste darf fehlen', () => {
  assert.equal(notes(write([[3, 4, 3]], [chord('i'), chord('V')]).bars[0]), 'G3 4, +B3 4, +E4 4, B3 2, +D♯4 2, +F♯4 2');
  assert.equal(notes(write([[4, 4, 4]], [null, chord('i')]).bars[0]), 'r 4, G3 4, +B3 4, +E4 4');
});
test('Akkordzeile: Einsatz des zweiten Akkords je Taktart', () => {
  const split = (beats, type) => {
    const t = write([[beats, type, (beats * 4) / type]], []).teilung[0];
    return t && [t.ab, t.schlag];
  };
  assert.deepEqual(split(4, 4), [0.5, 3]);
  assert.deepEqual(split(3, 4), [0.5, 3]);
  assert.deepEqual(split(2, 2), [0.5, 2]);
  assert.deepEqual(split(5, 4), [0.75, 4]);
  assert.deepEqual(split(6, 8), [0.375, 2]);
  assert.equal(split(1, 4), null);
});
test('Akkordzeile: Ein Auftakt lässt sich nicht teilen', () =>
  assert.deepEqual(write([[4, 4, 1], [4, 4, 4]], []).teilung.map(t => t && t.schlag), [null, 3]));
test('Akkordzeile: 5/4 braucht zwei gebundene Noten', () => {
  const { bars } = write([[5, 4, 5]], [chord('i'), null]);
  assert.equal(notes(bars[0]), 'G3 8(, +B3 8(, +E4 8(, G3 2), +B3 2), +E4 2)');
  assert.equal(all(bars[0], 'tied').length, 6);
});
test('Akkordzeile: Tonart und Taktart kommen mit, auch ein Wechsel mitten im Stück', () => {
  const { bars } = write([[4, 4, 4], [4, 4, 4], [3, 4, 3]], []);
  assert.deepEqual(bars.map(b => text(b, 'fifths') + '|' + text(b, 'beats')), ['1|4', '|', '|3']);
  assert.equal(notes(bars[2]), 'r 6');
});
test('Akkordzeile: Schlüssel je nach Lage', () => {
  const clefs = lage => text(write([[4, 4, 4]], [], { lage }).bars[0], 'sign');
  assert.deepEqual([clefs(), clefs('weit'), clefs('vierstimmig')], ['G', 'F', 'G F']);
});
test('Akkordzeile: vierstimmig steht der Bass in der unteren Zeile', () => {
  const a = chord('i');
  const { bars } = write([[4, 4, 4]], [{ ...a, toene: Q.stimmfuehrung([a])[0] }, null], { lage: 'vierstimmig' });
  assert.equal(notes(bars[0]), 'B3 8, +E4 8, +G4 8, E2 8');
  assert.equal(text(bars[0], 'staff'), '1 1 1 2');
  assert.equal(text(all(bars[0], 'backup')[0], 'duration'), '8');
});
test('Akkordzeile: Akkordsymbole nur auf Wunsch', () => {
  const symbols = o => all(write([[4, 4, 4]], [chord('i'), chord('V/D♯')], o).bars[0], 'harmony').map(h => [text(h, 'root-step'), text(h, 'kind'), text(h, 'bass-step')].join(' ').trim());
  assert.deepEqual(symbols({ symbole: true }), ['E minor', 'B major D']);
  assert.deepEqual(symbols(), []);
});
test('Akkordzeile: Der Schlussstrich steht auch unten', () => {
  const end = '<barline location="right"><bar-style>light-heavy</bar-style></barline>';
  assert.equal(text(write([[4, 4, 4, end]], []).bars[0], 'bar-style'), 'light-heavy');
});
