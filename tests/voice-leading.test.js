// Slash-Akkorde und vierstimmiger Satz, core/numerals.js und core/voice-leading.js
const { test } = require('node:test'), assert = require('node:assert/strict');
const Q = require('./load')('core/analysis.js', 'core/numerals.js', 'core/voice-leading.js');
const key = Q.stufen.leiter('E-Moll');
const chords = text => text.split(' ').map(s => (s === '–' ? null : Q.stufen.akkord(s, key)));
const voicing = text => Q.stimmfuehrung(chords(text)).map(v => v && v.map(t => t.m).join(' '));

test('Slash-Akkord: Basston, Stufe, Angabe und Name', () => {
  const a = Q.stufen.akkord('V/D♯', key);
  assert.deepEqual([a.stufe, a.angabe, a.name, a.bass.name], ['V', 'V/D♯', 'H/D♯', 'D♯']);
  assert.equal(Q.stufen.akkord('V/Dis', key).angabe, 'V/D♯');
});
test('Slash-Akkord: leitereigen nur, wenn auch der Basston zur Leiter gehört', () => {
  assert.equal(Q.stufen.akkord('i/D', key).eigen, true);
  assert.equal(Q.stufen.akkord('i/C♯', key).eigen, false);
});
test('Slash-Akkord: In enger und weiter Lage liegt der Basston ganz unten', () =>
  [false, true].forEach(wide =>
    ['i/G', 'i/H', 'i/D', 'iv/E', '♭VI/E', 'V/D♯'].forEach(s => {
      const a = Q.stufen.akkord(s, key, wide), low = a.toene.reduce((x, y) => (y.m < x.m ? y : x));
      assert.equal(low.name, a.bass.name, s);
    })));
test('Slash-Akkord: Töne in enger und weiter Lage', () => {
  const notes = (s, wide) => Q.stufen.akkord(s, key, wide).toene.map(t => t.m).sort((a, b) => a - b).join(' ');
  assert.deepEqual([notes('i/G'), notes('V/D♯'), notes('i/D')], ['55 59 64', '63 66 71', '62 64 67 71']);
  assert.deepEqual([notes('i/G', true), notes('i/D', true)], ['43 52 59', '38 40 47 55']);
});
test('Schrägstrich trennt zwei Akkorde oder nennt den Basston', () => {
  assert.deepEqual([...Q.stufen.trenne('i/V')], ['i', 'V']);
  assert.deepEqual([...Q.stufen.trenne('i/V/D♯')], ['i', 'V/D♯']);
  assert.deepEqual([...Q.stufen.trenne('i/G/bVI')], ['i/G', 'bVI']);
  assert.deepEqual([...Q.stufen.trenne('/iv')], ['', 'iv']);
});

// Em F♯ Am H Em
test('vierstimmig: Umkehrungen mit kurzen Wegen', () =>
  assert.deepEqual(voicing('i II iv V i'), ['40 59 64 67', '42 58 61 66', '45 57 60 64', '47 59 63 66', '52 59 64 67']));
test('vierstimmig: Der Bass ist der Grundton oder der Ton nach dem Schrägstrich, darüber steht der volle Dreiklang', () =>
  Q.stimmfuehrung(chords('i V/D♯ ♭III/D ii° ♭VI')).forEach((v, i) => {
    const a = chords('i V/D♯ ♭III/D ii° ♭VI')[i];
    assert.equal(v[0].name, a.bass.name);
    assert.ok(v[0].bass && v[0].m < v[1].m);
    assert.deepEqual(v.slice(1).map(t => t.p).sort(), a.dreiklang.map(t => t.p).sort());
  }));
test('vierstimmig: Oberstimmen springen nie weiter als eine große Terz, auch über leere Takte', () => {
  const all = 'i ii° II ♭III iv v V ♭VI ♭VII'.split(' ');
  for (const a of all) for (const b of all) for (const c of all) {
    const v = Q.stimmfuehrung(chords(`${a} ${b} – ${c}`)).filter(Boolean);
    v.slice(1).forEach((x, i) => [1, 2, 3].forEach(j =>
      assert.ok(Math.abs(x[j].m - v[i][j].m) <= 4, `${a} ${b} ${c}`)));
  }
});
test('vierstimmig: Eine spätere Änderung lässt die Akkorde davor liegen', () =>
  assert.deepEqual(voicing('i iv V i').slice(0, 2), voicing('i iv ♭VII ♭III').slice(0, 2)));
