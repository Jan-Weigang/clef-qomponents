// Stufen lesen und färben, für <qlef-harmonie> und <qlef-stufen>.
//   QLEF.stufen.akkord('♭VI',leiter,weit)   {stufe,name,grund,art,dur,eigen,toene:[{name,p,m,l,v}]}, unbekannt: null. weit: weite Lage im Bassschlüssel
//   QLEF.stufen.leiter('E-Moll')            ['E','F♯',…], unbekannt: null
//   QLEF.stufen.bezug(leiter,tonart)        die beiden Attribute lesen: {leiter} oder {fehler}
//   QLEF.stufen.marken(x,vor,nach)          Markierungen aus QLEF.marken, die auf Akkord x zutreffen: [[Markierung, CSS], …]
//   QLEF.stufen.stil                        Farben der Kästen: leitereigen und leiterfremd
// Die Markierungen selbst legt die Seite in QLEF.marken fest, erklärt in elements/harmonize.js.
(function () {
  var STAMM = 'CDEFGAH',
    HALB = [0, 2, 4, 5, 7, 9, 11],
    ZAHL = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'],
    ARTEN = {
      dur: [[0, 4, 7], ''],
      moll: [[0, 3, 7], 'm'],
      vermindert: [[0, 3, 6], '°'],
      uebermaessig: [[0, 4, 8], '+'],
    },
    TIEF = 55, // tiefster Akkordton (G3): Alle Akkorde liegen in derselben Oktave, so entstehen Umkehrungen mit kurzen Wegen
    TIEF_WEIT = 38, // weite Lage: tiefster Grundton (D2), so bleiben alle Akkorde nah an der Notenzeile im Bassschlüssel
    FARBEN =
      '.k.eigen{border-color:var(--eigen)}.k.fremd{border-color:color-mix(in srgb,var(--fremd) 60%,var(--papier));background:color-mix(in srgb,var(--fremd) 14%,var(--papier))}';
  QLEF.marken = QLEF.marken || [];
  function mod(x) {
    return ((x % 12) + 12) % 12;
  }

  // Stufe: Zahl wie über einer Dur-Tonleiter (♭III = kleine Terz), groß = Dur, klein = Moll, ° vermindert, + übermäßig
  function akkord(text, leiter, weit) {
    var q = /^([♭♯b#]*)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)([°o+]?)$/.exec(text);
    if (!q) return null;
    var gross = q[2] === q[2].toUpperCase();
    if (q[3] && gross !== (q[3] === '+')) return null;
    var A = QLEF.analyse,
      n = ZAHL.indexOf(q[2].toUpperCase()),
      vor = q[1].replace(/b/g, '♭').replace(/#/g, '♯'),
      art = q[3] ? (q[3] === '+' ? 'uebermaessig' : 'vermindert') : gross ? 'dur' : 'moll',
      grund = mod(
        A.hoehe(leiter[0]) +
          HALB[n] +
          vor.split('').reduce(function (s, z) {
            return s + (z === '♯' ? 1 : -1);
          }, 0),
      ),
      l0 = A.ton(leiter[0]).l + n,
      pc = leiter.map(A.hoehe),
      toene = ARTEN[art][0].map(function (h, i) {
        var l = (l0 + 2 * i) % 7,
          p = mod(grund + h),
          v = mod(p - HALB[l] + 6) - 6,
          m = weit ? TIEF_WEIT + mod(grund - TIEF_WEIT) + h + (i === 1 ? 12 : 0) : TIEF + mod(p - TIEF);
        return { name: A.name(STAMM[l], v), p: p, m: m, l: l, v: v };
      });
    return {
      stufe: vor + q[2] + q[3].replace('o', '°'),
      name: toene[0].name + ARTEN[art][1],
      grund: grund,
      art: art,
      dur: art === 'dur',
      toene: toene,
      eigen: toene.every(function (t) {
        return pc.indexOf(t.p) >= 0;
      }),
    };
  }
  // „E-Moll“ wird zur Leiter. Ohne Treffer null
  function leiterAus(text) {
    var l = QLEF.analyse.leiter(text);
    return l && l.toene;
  }
  // Attribute leiter und tonart lesen: {leiter} oder, wenn etwas dasteht und nicht lesbar ist, {fehler}
  function bezug(leiter, tonart) {
    var l = leiter ? QLEF.analyse.toene(leiter) : leiterAus(tonart);
    if (l) return { leiter: leiter ? l.map(t => t.name) : l };
    if (leiter)
      return {
        fehler: 'In der Leiter „' + leiter + '“ stehen nicht nur Töne. Möglich ist zum Beispiel „E F♯ G A H C D“.',
      };
    return tonart
      ? { fehler: 'Die Tonart „' + tonart + '“ ist unbekannt. Möglich sind zum Beispiel „E-Moll“ und „D-Dorisch“.' }
      : {};
  }
  // Eigene Markierungen des Projekts, die auf Akkord x zutreffen: [Markierung, CSS]
  function markenFuer(x, vor, nach) {
    return QLEF.marken.reduce(function (l, m) {
      if (m.wenn && m.wenn(x)) l.push([m, m.css]);
      if (m.wechsel) {
        var her = vor && m.wechsel(vor, x),
          hin = nach && m.wechsel(x, nach);
        if (her || hin) l.push([m, [m.css, hin && m.cssVon, her && m.cssNach].filter(Boolean).join(';')]);
      }
      return l;
    }, []);
  }
  QLEF.stufen = { akkord: akkord, leiter: leiterAus, bezug: bezug, marken: markenFuer, stil: FARBEN };
})();
