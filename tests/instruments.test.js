// Klang: Was bedeutet das Attribut klang, und welcher Ton klingt womit?
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
globalThis.HTMLElement = class {};
const QLEF = require('./load')('core/component.js', 'core/instruments.js');
QLEF.klang = { KLAENGE: { klavier: {}, floete: {}, rhodes: {} } };

function task(klang, standardklang) {
  const e = { standardklang, wert: n => (n === 'klang' ? klang : null), klangteil: x => x.system || 0 };
  return new QLEF.Instrumente(e);
}
const sound = (i, x) => i.belege([x])[0].klang;

describe('klang lesen', () => {
  const cases = {
    'flöte': [['floete', 1]],
    'floete': [['floete', 1]],
    'Rhodes 60': [['rhodes', 0.6]],
    'flöte, rhodes 60': [['floete', 1], ['rhodes', 0.6]],
    'klavier 0': [['klavier', 0]],
  };
  for (const [text, expected] of Object.entries(cases))
    test(text, () => assert.deepEqual(QLEF.Instrumente.lies(text).map(k => [k.name, k.laut]), expected));
});

describe('Töne belegen', () => {
  test('ohne Attribut klingt das Klavier', () => assert.equal(sound(task(null), { m: 60, system: 0 }).name, 'klavier'));
  test('die Vorgabe der Aufgabe gilt ohne Attribut', () =>
    assert.equal(sound(task(null, 'flöte, rhodes 60'), { m: 60, system: 1 }).name, 'rhodes'));
  test('das Attribut geht vor', () => assert.equal(sound(task('klavier', 'flöte'), { m: 60, system: 0 }).name, 'klavier'));
  test('eine Angabe gilt für alle Notenzeilen', () => assert.equal(sound(task('flöte'), { m: 60, system: 1 }).name, 'floete'));
  test('jede Notenzeile hat ihre Angabe, die letzte gilt für die übrigen', () => {
    const i = task('flöte, rhodes 60, klavier');
    assert.deepEqual([0, 1, 2, 3].map(s => sound(i, { m: 60, system: s }).name), ['floete', 'rhodes', 'klavier', 'klavier']);
  });
  test('Einträge einer Folge nennen ihre Noten', () =>
    assert.equal(sound(task('flöte, rhodes'), { m: 48, noten: [{ m: 48, system: 1 }] }).name, 'rhodes'));
  test('Töne eines Teils teilen sich einen Klang', () => {
    const i = task('flöte');
    assert.equal(sound(i, { m: 60, system: 0 }), sound(i, { m: 62, system: 0 }));
  });
});
