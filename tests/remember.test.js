// Merken: Unter welchem Namen liegt eine Aufgabe, und was bleibt davon über das Neuladen hinweg?
const { beforeEach, describe, test } = require('node:test');
const assert = require('node:assert/strict');
globalThis.HTMLElement = class {};
const QLEF = require('./load')('core/component.js', 'core/remember.js');
QLEF.sende = () => {};

// Aufgabe ohne Browser: nur was QLEF.Merken von ihr braucht
function task(attributes, notes, tag = 'qlef-markieren', standard = []) {
  const e = {
    standard, ist: QLEF.Baustein.prototype.ist, wert: QLEF.Baustein.prototype.wert,
    get leistet() { return Reflect.get(QLEF.Baustein.prototype, 'leistet', this); },
    localName: tag, quelltext: notes, sicherung: null, pruefung: { geloest: false, checke() {} }, restored: null,
    getAttributeNames: () => Object.keys(attributes),
    getAttribute: n => attributes[n] ?? null,
    hasAttribute: n => n in attributes,
    stelleHer(s) { e.restored = s; },
  };
  e.merken = new QLEF.Merken(e);
  e.enter = s => { e.sicherung = s; e.pruefung.geloest = false; e.merken.halteFest(); };
  e.solve = () => { e.merken.schaffe(); e.pruefung.geloest = true; e.merken.halteFest(); };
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
  test('kontext="lernen" ist der Standard, "leisten" eine andere Aufgabe', () => {
    assert.equal(key({ stimmen: '3', merken: '', kontext: 'lernen' }, '<a> <b/> </a>'), base);
    assert.notEqual(key({ stimmen: '3', merken: '', kontext: 'leisten' }, '<a> <b/> </a>'), base);
  });
  [['Attribut geändert', { stimmen: '2' }, '<a> <b/> </a>'], ['Attribut dazu', { stimmen: '3', gesucht: 'E' }, '<a> <b/> </a>'],
    ['Noten geändert', { stimmen: '3' }, '<a> <c/> </a>'], ['anderer Tag', { stimmen: '3' }, '<a> <b/> </a>', 'qlef-eintragen']]
    .forEach(([name, ...a]) => test('anders: ' + name, () => assert.notEqual(key(...a), base)));
});

describe('Schalter und ihre Schreibweise', () => {
  const on = (attributes, standard) => n => task(attributes, '', 'qlef-markieren', standard).ist(n);
  test('ohne Wert, „true“ und jeder andere Text schalten ein', () =>
    ['', 'true', ' TRUE ', 'button'].forEach(w => assert.equal(on({ klebt: w })('klebt'), true, w)));
  test('„false“ schaltet aus, auch großgeschrieben', () =>
    ['false', 'False', ' FALSE '].forEach(w => assert.equal(on({ klebt: w })('klebt'), false, w)));
  test('ohne Attribut gilt der Standard des Bausteins', () => {
    assert.equal(on({})('checken'), false);
    assert.equal(on({}, ['checken'])('checken'), true);
    assert.equal(on({ checken: 'false' }, ['checken'])('checken'), false);
  });
  test('true und false sind nie der Text', () => {
    const value = w => task({ loesung: w }, '').wert('loesung');
    assert.deepEqual([value('true'), value(''), value('false'), value('E-Moll')], ['', '', null, 'E-Moll']);
  });
  const S = ['checken', 'fehler-markieren'], name = a => key(a, '<a/>', 'qlef-markieren', S);
  test('der Name im Speicher hängt nicht an der Schreibweise', () => {
    assert.equal(name({ checken: '' }), name({}));
    assert.equal(name({ checken: 'true', 'fehler-markieren': 'false' }), name({}));
    assert.equal(name({ checken: '' }), key({ checken: '' }, '<a/>')); // wie vor dem Standard
    assert.notEqual(name({ checken: 'false' }), name({}));
  });
});

describe('Fortschritt', () => {
  const A = { merken: '', gesucht: 'E' };
  const progress = e => e.merken.fortschritt;
  test('Eingabe und Siegel sind nach dem Neuladen wieder da', () => {
    const e = task(A); e.enter([1]); e.solve();
    const f = task(A);
    assert.deepEqual(f.restored, [1]);
    assert.equal(f.merken.richtig, true);
    assert.deepEqual(progress(f), { started: true, helped: false, solved: true });
  });
  test('genutzte Hilfe zählt auch nach dem Neuladen', () => {
    task(A).merken.mitHilfe('hilfe');
    const e = task(A); e.enter([1]); e.solve();
    assert.deepEqual(progress(e), { started: true, helped: true, solved: true });
  });
  test('Hilfe oder Lösung erst nach dem Lösen zählt nicht als Hilfe', () => {
    const e = task(A); e.enter([1]); e.solve(); e.merken.mitHilfe('hilfe');
    assert.deepEqual(progress(e), { started: true, helped: false, solved: true });
  });
  test('Siegel: meister auf Anhieb, gold nach falschem Checken, silber mit Hilfestellung, holz mit Lösung', () => {
    const level = (...help) => { const e = task({ gesucht: 'E' }); help.forEach(a => a.startsWith('fehler') ? (e.sicherung = [a], e.merken.verfehle()) : e.merken.mitHilfe(a)); e.enter([1]); e.solve(); return e.merken.stufe; };
    assert.deepEqual([level(), level('fehler'), level('fehler', 'fehler'), level('fehler 1', 'fehler 2'), level('hilfe'), level('fehler', 'hilfe'), level('loesung'), level('hilfe', 'loesung')], ['meister', 'gold', 'gold', 'silber', 'silber', 'silber', 'holz', 'holz']);
  });
  test('falsches Checken zählt auch nach dem Neuladen, nach dem Lösen aber nicht mehr', () => {
    const e = task(A); e.sicherung = [0]; e.merken.verfehle(); e.enter([1]);
    const f = task(A); f.solve();
    assert.equal(f.merken.stufe, 'gold');
    const g = task({ merken: '', gesucht: 'F' }); g.enter([1]); g.solve(); g.sicherung = [0]; g.merken.verfehle(); g.solve();
    assert.equal(g.merken.stufe, 'meister');
    assert.equal(progress(g).helped, false);
  });
  test('silber nach zwei Fehlern gilt trotzdem als ohne Hilfe gelöst, auch wenn danach die Hilfe aufgeht', () => {
    const e = task(A); [[0], [2]].forEach(s => { e.sicherung = s; e.merken.verfehle(); e.merken.halteFest(); }); e.enter([1]); e.solve(); e.merken.mitHilfe('hilfe');
    assert.equal(e.merken.stufe, 'silber');
    assert.deepEqual(progress(task(A)), { started: true, helped: false, solved: true });
  });
  test('Lösung erst nach dem Lösen angesehen: das Siegel bleibt, auch nach dem Neuladen', () => {
    const e = task(A); e.merken.mitHilfe('hilfe'); e.enter([1]); e.solve(); e.merken.mitHilfe('loesung'); e.solve();
    assert.equal(task(A).merken.stufe, 'silber');
  });
  test('einmal gelöst bleibt gelöst, das bessere Siegel zählt', () => {
    const e = task(A); e.enter([1]); e.solve(); e.merken.mitHilfe('hilfe'); e.enter(null);
    const f = task(A);
    assert.equal(f.restored, null);
    assert.equal(f.merken.richtig, false);
    assert.deepEqual(progress(f), { started: false, helped: false, solved: true });
  });
  test('dieselbe Aufgabe zweimal offen: gelöst geht nicht verloren', () => {
    const e = task(A), f = task(A); e.enter([1]); e.solve(); f.enter([2]);
    assert.equal(progress(task(A)).solved, true);
  });
  test('ohne merken wird nichts gespeichert, der Fortschritt aber gemeldet', () => {
    const e = task({ gesucht: 'E' }); e.enter([1]); e.enter([2]); e.solve();
    assert.equal(store.size, 0);
    assert.deepEqual(sent.map(s => s[1]), [{ started: false, helped: false, solved: false }, { started: true, helped: false, solved: false }, { started: true, helped: false, solved: true }]);
  });
  test('gelöscht und neu begonnen', () => {
    const e = task(A); e.enter([1]); e.enter(null);
    assert.deepEqual(progress(task(A)), { started: false, helped: false, solved: false });
    assert.equal(store.size, 0);
    e.enter([2]);
    assert.deepEqual(progress(task(A)), { started: true, helped: false, solved: false });
  });
});
