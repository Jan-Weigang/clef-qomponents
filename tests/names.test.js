// Der gemeinsame Leser für Namen: deutsche und internationale Schreibweisen hinein, immer dieselbe Schreibweise heraus
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('./load')('core/analysis.js').analyse;

const names = l => l.map(x => x.name).join(' ');

describe('ton: einzelne Töne', () => {
  // [Eingabe, Name, Oktave]
  [['C', 'C'], ['F♯', 'F♯'], ['F#', 'F♯'], ['Fis', 'F♯'], ['fis', 'F♯'], ['E♭', 'E♭'], ['Eb', 'E♭'], ['Es', 'E♭'], ['es', 'E♭'],
    ['As', 'A♭'], ['Ces', 'C♭'], ['H', 'H'], ['His', 'H♯'], ['B', 'B♭'], ['b', 'B♭'], ['B♭', 'B♭'], ['Bb', 'B♭'], ['Hb', 'B♭'],
    ['Fisis', 'F♯♯'], ['F##', 'F♯♯'], ['Eses', 'E♭♭'], ['Asas', 'A♭♭'], ['Heses', 'B♭♭'], ['B♭♭', 'B♭♭'],
    ['C4', 'C', 4], ['F♯4', 'F♯', 4], ['Eb4', 'E♭', 4], ['Fis5', 'F♯', 5], ['B3', 'B♭', 3], ['F♮4', 'F', 4]]
    .forEach(([text, name, octave = null]) => test(`„${text}“ ist ${name}${octave ?? ''}`, () => {
      const t = A.ton(text);
      assert.ok(t, 'nicht erkannt');
      assert.equal(t.name, name);
      assert.equal(t.oktave, octave);
      assert.equal(A.name('CDEFGAH'[t.l], t.v), name);
    }));
});

describe('toene: Folgen von Tönen', () => {
  [['E F♯ G', 'E F♯ G'], ['E Fis G', 'E F♯ G'], ['C, D, Es', 'C D E♭'], ['E – D♯ – E', 'E D♯ E'], ['E-D-C', 'E D C'],
    ['1. Stimme: E D♯ E (oben)', 'E D♯ E'], ['E-Moll: E F♯ G A H C D, gleiche Töne wie G-Dur', 'E F♯ G A H C D']]
    .forEach(([text, notes]) => test(`„${text}“`, () => assert.equal(names(A.toene(text)), notes)));
});

describe('findeLeiter: Tonleiter in einem Satz', () => {
  [['E-Moll', 'E F♯ G A H C D'],
    ['fis-moll', 'F♯ G♯ A H C♯ D E'],
    ['Die Melodie steht in Es-Dur.', 'E♭ F G A♭ B♭ C D'],
    ['Das Stück ist in E-Dorisch, nicht in E-Moll', 'E F♯ G A H C♯ D'],
    ['Töne aus A harmonisch Moll', 'A H C D E F G♯'],
    ['in „A-Moll-Pentatonik“', 'A C D E G'],
    ['E-Moll-Tonleiter', 'E F♯ G A H C D'],
    ['E-Dorisch: E F♯ G A H C♯ D', 'E F♯ G A H C♯ D'],
    ['Eigene Leiter: C Es Fis G B', 'C E♭ F♯ G B♭'],
    ['B-Dur', 'B♭ C D E♭ F G A']]
    .forEach(([text, notes]) => test(`„${text}“`, () => assert.equal(A.findeLeiter(text).toene.join(' '), notes)));
});

describe('dreiklang: Grundton und Art', () => {
  [['C', 'C', 'dur'], ['Em', 'E', 'moll'], ['Fism', 'F♯', 'moll'], ['F♯m', 'F♯', 'moll'], ['Es', 'E♭', 'dur'], ['B', 'B♭', 'dur'], ['Bm', 'B♭', 'moll'],
    ['E-Moll', 'E', 'moll'], ['E-Dur', 'E', 'dur'], ['H°', 'H', 'vermindert'], ['Hdim7', 'H', 'vermindert'], ['Hm7♭5', 'H', 'vermindert'], ['Hø', 'H', 'vermindert'],
    ['G+', 'G', 'uebermaessig'], ['Gaug7', 'G', 'uebermaessig'],
    ['G♭maj7', 'G♭', 'dur'], ['D7', 'D', 'dur'], ['Am7', 'A', 'moll'], ['Dsus4', 'D', 'dur'], ['C6', 'C', 'dur'], ['C6/9', 'C', 'dur'],
    // akkord() kennt diese Zeichen nicht, der Dreiklang steht trotzdem fest
    ['Cadd9', 'C', 'dur'], ['Am9', 'A', 'moll'], ['Amin7', 'A', 'moll'], ['A-7', 'A', 'moll'], ['Am(maj7)', 'A', 'moll'], ['G7♭9', 'G', 'dur'], ['Gmaj9', 'G', 'dur'],
    ['Em/G', 'E', 'moll', 'G'], ['C/Es', 'C', 'dur', 'E♭'], ['Fism7/E', 'F♯', 'moll', 'E']]
    .forEach(([text, grund, art, bass = null]) => test(`„${text}“`, () => assert.deepEqual(A.dreiklang(text), { grund, art, bass })));
});

describe('intervall: Namen und Halbtonschritte', () => {
  [['kleine Terz', { name: 'kleine Terz', st: 2, h: 3, art: 'kleine' }],
    ['Große Sexte', { name: 'große Sexte', st: 5, h: 9, art: 'große' }],
    ['übermäßige Quarte', { name: 'übermäßige Quarte', st: 3, h: 6, art: 'überm.' }],
    ['verm. Quinte', { name: 'verminderte Quinte', st: 4, h: 6, art: 'verm.' }],
    ['reine Oktave', { name: 'reine Oktave', st: 7, h: 12, art: 'reine' }],
    ['Terz', { name: 'Terz', st: 2 }],
    ['Tritonus', { name: 'Tritonus', h: 6, tritonus: true }],
    ['3', { name: '3 Halbtonschritte', h: 3 }], ['1 HTS', { name: '1 Halbtonschritt', h: 1 }]]
    .forEach(([text, expected]) => test(`„${text}“`, () => assert.deepEqual(A.intervall(text), expected)));
});

describe('leiterName: was als „Gesucht: …“ dasteht', () => {
  [
    ['e-moll', 'E-Moll'],
    ['A harmonisch Moll', 'A-harmonisch Moll'],
    ['E-Dorisch: E F♯ G A H C♯ D', 'E-Dorisch'],
    ['E F♯ G A H', ''],
    ['Tritonus', ''],
    [null, ''],
  ].forEach(([text, name]) => test(`„${text}“`, () => assert.equal(A.leiterName(text), name)));
});
