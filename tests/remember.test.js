// Merken: Unter welchem Namen liegt eine Aufgabe, und was bleibt davon über das Neuladen hinweg?
const { beforeEach, describe, test } = require('node:test');
const assert = require('node:assert/strict');
const QLEF = require('./load')('core/remember.js');
QLEF.sende = () => {};

// Aufgabe ohne Browser: nur was QLEF.Merken von ihr braucht
function task(attributes, notes, tag = 'qlef-markieren') {
  const e = {
    localName: tag, quelltext: notes, sicherung: null, fertigGeloest: false, restored: null,
    getAttributeNames: () => Object.keys(attributes),
    getAttribute: n => attributes[n],
    hasAttribute: n => n in attributes,
    stelleHer(s) { e.restored = s; },
  };
  e.merken = new QLEF.Merken(e);
  e.enter = s => { e.sicherung = s; e.fertigGeloest = false; e.merken.halteFest(); };
  e.solve = withHelpButton => { e.merken.schaffe(withHelpButton); e.fertigGeloest = true; e.merken.halteFest(); };
  e.merken.beginne();
  e.merken.stelleHer();
  return e;
}
let store, sent;
beforeEach(() => {
  store = new Map();
  sent = [];
  QLEF.sende = (e, name, detail) => sent.push([name, detail]);
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
});
const key = (...a) => task(...a).merken.schluessel;

describe('Name im Speicher', () => {
  const base = key({ stimmen: '3', merken: '' }, '<a>\n  <b/>\n</a>');
  test('Tag und Hash, ohne Seite und id', () => assert.match(base, /^qlef-markieren:[0-9a-z]+$/));
  test('gleich bei anderer Reihenfolge, Aussehen und Zeilenenden', () =>
    assert.equal(key({ merken: '', id: 'x', 'class': 'y', tempo: '120', src: 'neu.xml', stimmen: '3' }, '<a>\r\n<b/>\r\n</a>'), base));
  [['Attribut geändert', { stimmen: '2' }, '<a> <b/> </a>'], ['Attribut dazu', { stimmen: '3', gesucht: 'E' }, '<a> <b/> </a>'],
    ['Noten geändert', { stimmen: '3' }, '<a> <c/> </a>'], ['anderer Tag', { stimmen: '3' }, '<a> <b/> </a>', 'qlef-eintragen']]
    .forEach(([name, ...a]) => test('anders: ' + name, () => assert.notEqual(key(...a), base)));
});

describe('Fortschritt', () => {
  const A = { merken: '', gesucht: 'E' };
  const progress = e => e.merken.fortschritt;
  test('Eingabe und Siegel sind nach dem Neuladen wieder da', () => {
    const e = task(A); e.enter([1]); e.solve(true);
    const f = task(A);
    assert.deepEqual(f.restored, [1]);
    assert.equal(f.merken.richtig, true);
    assert.deepEqual(progress(f), { reset: false, started: true, helped: false, solved: true });
  });
  test('genutzte Hilfe zählt auch nach dem Neuladen', () => {
    task(A).merken.mitHilfe();
    const e = task(A); e.enter([1]); e.solve(true);
    assert.deepEqual(progress(e), { reset: false, started: true, helped: true, solved: true });
  });
  test('einmal gelöst bleibt gelöst, das bessere Siegel zählt', () => {
    const e = task(A); e.enter([1]); e.solve(true); e.merken.mitHilfe(); e.enter(null);
    const f = task(A);
    assert.equal(f.restored, null);
    assert.equal(f.merken.richtig, false);
    assert.deepEqual(progress(f), { reset: true, started: false, helped: false, solved: true });
  });
  test('dieselbe Aufgabe zweimal offen: gelöst geht nicht verloren', () => {
    const e = task(A), f = task(A); e.enter([1]); e.solve(true); f.enter([2]);
    assert.equal(progress(task(A)).solved, true);
  });
  test('ohne merken wird nichts gespeichert, der Fortschritt aber gemeldet', () => {
    const e = task({ gesucht: 'E' }); e.enter([1]); e.enter([2]); e.solve(false);
    assert.equal(store.size, 0);
    assert.deepEqual(sent.map(s => s[1]), [{ reset: false, started: false, helped: false, solved: false }, { reset: false, started: true, helped: false, solved: false }, { reset: false, started: true, helped: false, solved: true }]);
  });
  test('gelöscht und neu begonnen', () => {
    const e = task(A); e.enter([1]); e.enter(null);
    assert.deepEqual(progress(task(A)), { reset: true, started: false, helped: false, solved: false });
    e.enter([2]);
    assert.deepEqual(progress(task(A)), { reset: false, started: true, helped: false, solved: false });
  });
});
