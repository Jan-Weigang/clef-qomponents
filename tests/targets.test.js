// Ziele von data-update: erwartete Töne als Text, dahinter die Nummer des Tons (wer wird zu wem?)
const test = require('node:test'), assert = require('node:assert/strict');
const QLEF = require('./load.js')('core/analysis.js', 'core/targets.js');

let nr;
const bild = t => ((nr = 0), t.split(' ').map(s => s.split('+').map(x => ({ n: x.slice(0, -1), o: +x.slice(-1), id: ++nr }))));
const text = b => b.map(s => s.map(x => x.n + x.o + ':' + x.id).join('+')).join(' ');
const wege = (von, ziel) => { const z = QLEF.ziele(bild(von), ziel); assert.equal(z.fehler, ''); return z.bilder.map(text); };
const pruefe = (von, ziel, ...soll) => test(von + ' → ' + ziel, () => assert.deepEqual(wege(von, ziel), soll));

test.describe('Akkorde', () => {
  pruefe('H3+E4+G4', '1:Em', 'E4:2+G4:3+H4:1');
  pruefe('E4+G4+H4', '1:Em/H', 'H3:3+E4:1+G4:2');
  pruefe('E4+G4+H4', '1:E', 'E4:1+G♯4:2+H4:3');
  pruefe('E4+G4+H4', '1:C/E', 'E4:1+G4:2+C5:3');
  pruefe('E4+G4+H4', '1:E4+H4+G5', 'E4:1+H4:3+G5:2');
  pruefe('G4+H4+D5', '1:G7', 'G4:1+H4:2+D5:3+F5:4');
  pruefe('G4+H4+D5+F5', '1:G', 'G4:1+H4:2+D5:3');
  pruefe('C4+E4+G4+C5', '1:Cm', 'C4:1+E♭4:2+G4:3+C5:4');
  pruefe('E4+G4+H4 C4+E4+G4', '1:E 2:Cm', 'E4:1+G♯4:2+H4:3 C4:4+E♭4:5+G4:6');
});
test.describe('Tonleitern', () => {
  const d = 'D4 E4 F4 G4 A4 B♭4 C5 D5';
  pruefe(d, '1-8:F-Dur', 'E4:2 F4:3 G4:4 A4:5 B♭4:6 C5:7 D5:1 E5:8', 'F4:3 G4:4 A4:5 B♭4:6 C5:7 D5:1 E5:2 F5:8');
  pruefe(d, '1-8:D-Dorisch', 'D4:1 E4:2 F4:3 G4:4 A4:5 H4:6 C5:7 D5:8');
  pruefe(d, '1-8:C-Dur', 'C4:7 D4:1 E4:2 F4:3 G4:4 A4:5 H4:6 C5:8');
  pruefe('F4 G4 A4 B♭4 C5 D5 E5 F5', '1-8:D-Moll', 'E4:7 F4:1 G4:2 A4:3 B♭4:4 C5:5 D5:6 E5:8', 'D4:6 E4:7 F4:1 G4:2 A4:3 B♭4:4 C5:5 D5:8');
});
test('einzelner Ton', () => assert.deepEqual(wege('E4 G4', '2:G♯4'), ['E4:1 G♯4:2']));
test('der Name kommt aus dem Ziel', () => assert.deepEqual(QLEF.ziele(bild('E4+G4+H4'), '1:C/E').namen, { 1: 'C/E' }));
test.describe('Fehler lassen das Bild, wie es ist', () => {
  for (const z of ['Em', '9:Em', '1:Xy', '1:E4+Q4', '1-2:F-Dur', '2-1:Em'])
    test(z, () => { const e = QLEF.ziele(bild('E4+G4+H4 C4'), z); assert.notEqual(e.fehler, ''); assert.equal(e.bilder.length, 0); });
});
