// Stufen lesen und färben, für <qlef-harmonie> und <qlef-stufen>.
//   QLEF.stufen.akkord('♭VI',leiter,weit)   {stufe,angabe,name,grund,art,zusatz:'',dur,eigen,toene:[{name,p,m,l,v}],dreiklang,bass}, unbekannt: null. weit: weite Lage im Bassschlüssel
//                                           Slash-Akkord „V/D♯“: nach dem Schrägstrich steht der Basston. stufe bleibt „V“, angabe ist „V/D♯“, name „H/D♯“
//   QLEF.stufen.ausToenen(['G','H','E'],leiter)  umgekehrt: eingetragene Tonnamen von unten nach oben, {stufe,angabe,name,grund,art,zusatz,dur,eigen,bass}. null, wenn es kein Akkord ist.
//                                           Erkannt werden Dreiklänge, Septakkorde („V7“, „ii7“, „vii7♭5“) und Sus-Akkorde, deren Stufe immer groß steht („IIsus“, „V7sus“, der Name darunter sagt sus2 oder sus4).
//                                           art ist der Dreiklang darin, bei Sus-Akkorden ''. zusatz ist bei Dreiklängen '', sonst das Zeichen aus AKKORDE: 7, m7, maj7, m7♭5, sus4, 7sus4 …
//                                           Lage und Verdopplungen sind frei, die Schreibweise zählt: F – G♯ – C ist kein f-Moll. name ist, was dasteht, mit Basston also „Em/G“
//   QLEF.stufen.trenne('i/V/D♯')            zwei Akkorde in einem Takt: ['i','V/D♯']. Tonnamen nach dem Schrägstrich gehören zum Akkord davor
//   QLEF.stufen.eigene(leiter)              leitereigene Dreiklänge: auf jedem Ton zwei Terzen aus der Leiter geschichtet, [{stufe,grund,art}, …]
//   QLEF.stufen.leiter('E-Moll')            ['E','F♯',…], unbekannt: null
//   QLEF.stufen.bezug(leiter,tonart)        die beiden Attribute lesen: {leiter} oder {fehler}
//   QLEF.stufen.marken(x,vor,nach)          Markierungen aus QLEF.marken, die auf Akkord x zutreffen: [[Markierung, CSS], …]
//   QLEF.stufen.stil                        Farben der Kästen: leitereigen und leiterfremd
// Die Markierungen selbst legt die Seite in QLEF.marken fest, erklärt in elements/harmonize.js.
(function () {
  var STAMM = QLEF.analyse.STAMM,
    HALB = QLEF.analyse.HALB,
    ZAHL = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'],
    ARTEN = { dur: '', moll: 'm', vermindert: '°', uebermaessig: '+' }, // Zeichen wie in analysis.js
    TIEF = 55, // tiefster Akkordton (G3): Alle Akkorde liegen in derselben Oktave, so entstehen Umkehrungen mit kurzen Wegen
    TIEF_WEIT = 38, // weite Lage: tiefster Grundton (D2), so bleiben alle Akkorde nah an der Notenzeile im Bassschlüssel
    FARBEN =
      '.k.eigen{border-color:var(--eigen)}.k.fremd{border-color:color-mix(in srgb,var(--fremd) 60%,var(--papier));background:color-mix(in srgb,var(--fremd) 14%,var(--papier))}';
  QLEF.marken = QLEF.marken || [];
  function mod(x) {
    return ((x % 12) + 12) % 12;
  }
  function mod7(x) {
    return ((x % 7) + 7) % 7;
  }

  // Akkorde erkennen, die in Terzen geschichtet sind, und Sus-Akkorde
  function erkenne(namen) {
    return QLEF.analyse.bestimme(namen) || QLEF.analyse.bestimmeSus(namen);
  }
  // Auf jedem Ton der Leiter denselben Bau aus leitereigenen Tönen: [0,2,4] Dreiklänge, [0,2,4,6] Septakkorde, [0,3,4] Sus-Akkorde
  function geschichtet(leiter, bau) {
    var A = QLEF.analyse,
      L = leiter.filter((n, i) => leiter.indexOf(n) === i);
    return L.flatMap(g =>
      bau.reduce(
        (l, st) => l.flatMap(t => L.filter(x => mod7(A.platz(x) - A.platz(g)) === st).map(x => t.concat(x))),
        [[]],
      ),
    )
      .map(erkenne)
      .filter(Boolean);
  }
  // Terzen zählen nach Tonnamen, nicht nach Klang: F – G♯ – C ist in A-harmonisch Moll kein f-Moll.
  // Fehlt der Leiter ein Ton dafür (Pentatonik), entsteht auf dieser Stufe kein Dreiklang
  function eigene(leiter) {
    var A = QLEF.analyse;
    return geschichtet(leiter, [0, 2, 4]).map(d => {
      var art = Object.keys(ARTEN).find(a => ARTEN[a] === d.zusatz),
        n = mod7(A.platz(d.grund) - A.platz(leiter[0])),
        grund = A.hoehe(d.grund),
        v = mod(grund - A.hoehe(leiter[0]) - HALB[n] + 6) - 6,
        zahl = art === 'dur' || art === 'uebermaessig' ? ZAHL[n] : ZAHL[n].toLowerCase();
      return {
        stufe: (v < 0 ? '♭' : '♯').repeat(Math.abs(v)) + zahl + d.zusatz.replace('m', ''),
        grund: grund,
        art: art,
      };
    });
  }

  // Stufe: Zahl wie über einer Dur-Tonleiter (♭III = kleine Terz), groß = Dur, klein = Moll, ° vermindert, + übermäßig
  function akkord(text, leiter, weit) {
    var s = text.split('/'),
      unten = s.length > 1 ? basston(s[1]) : null;
    if (s.length > 2 || (s.length > 1 && !unten)) return null;
    var q = /^([♭♯b#]*)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)([°o+]?)$/.exec(s[0]);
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
      toene = A.akkord('C' + ARTEN[art]).halb.map(function (h, i) {
        var l = (l0 + 2 * i) % 7,
          p = mod(grund + h),
          v = mod(p - HALB[l] + 6) - 6,
          m = weit ? TIEF_WEIT + mod(grund - TIEF_WEIT) + h + (i === 1 ? 12 : 0) : TIEF + mod(p - TIEF);
        return { name: A.name(STAMM[l], v), p: p, m: m, l: l, v: v };
      });
    var stufe = vor + q[2] + q[3].replace('o', '°'),
      name = toene[0].name + ARTEN[art],
      slash = unten ? '/' + unten.name : '';
    return {
      stufe: stufe,
      angabe: stufe + slash,
      name: name + slash,
      grund: grund,
      art: art,
      zusatz: '',
      dur: art === 'dur',
      toene: unten ? mitBass(toene, unten, weit) : toene,
      dreiklang: toene,
      bass: unten || toene[0],
      eigen:
        eigene(leiter).some(e => e.grund === grund && e.art === art) &&
        (!unten || leiter.some(n => A.hoehe(n) === unten.p)),
    };
  }
  // Übliche Stufen nach Halbtönen über dem Grundton, auch wenn jemand H statt C♭ schreibt. Beim Tritonus entscheidet die Schreibweise: ♯IV oder ♭V
  var UEBLICH = ['I', '♭II', 'II', '♭III', 'III', 'IV', '', 'V', '♭VI', 'VI', '♭VII', 'VII'];
  function ausToenen(namen, leiter) {
    var A = QLEF.analyse,
      d = erkenne(namen);
    if (!d) return null;
    var sus = /sus/.test(d.zusatz),
      art = sus ? '' : A.dreiklang(d.grund + d.zusatz).art,
      grund = A.hoehe(d.grund),
      weit = mod(grund - A.hoehe(leiter[0])),
      zahl = UEBLICH[weit] || (mod7(A.platz(d.grund) - A.platz(leiter[0])) === 3 ? '♯IV' : '♭V'),
      // Das kleine m steckt schon in der kleinen Zahl
      stufe =
        (art === 'moll' || art === 'vermindert' ? zahl.toLowerCase() : zahl) +
        (sus ? d.zusatz.replace(/\d$/, '') : d.zusatz.replace(/^m(?!aj)/, ''));
    return {
      stufe: stufe,
      angabe: stufe,
      name: d.grund + d.zusatz + (namen[0] === d.grund ? '' : '/' + namen[0]),
      grund: grund,
      art: art,
      zusatz: d.toene.length > 3 || sus ? d.zusatz : '',
      dur: art === 'dur',
      bass: basston(namen[0]),
      eigen: geschichtet(
        leiter,
        d.toene.map(n => mod7(A.platz(n) - A.platz(d.grund))),
      ).some(e => A.hoehe(e.grund) === grund && e.zusatz === d.zusatz),
    };
  }
  function basston(text) {
    var t = /^[A-H]/.test(text) && QLEF.analyse.ton(text);
    return t ? { name: t.name, p: QLEF.analyse.hoehe(t.name), l: t.l, v: t.v } : null;
  }
  // Basston unten, die übrigen Töne direkt darüber. In weiter Lage springt der vorletzte eine Oktave hoch
  function mitBass(toene, bass, weit) {
    var tief = weit ? TIEF_WEIT : TIEF,
      b = Object.assign({}, bass, { m: tief + mod(bass.p - tief) }),
      rest = toene
        .filter(t => t.p !== bass.p)
        .map(t => Object.assign({}, t, { m: b.m + mod(t.p - b.m) }))
        .sort((x, y) => x.m - y.m);
    if (weit) rest[rest.length - 2].m += 12;
    return [b].concat(rest);
  }
  function trenne(text) {
    return text.split('/').reduce((l, s) => {
      if (l.length && basston(s)) l.push(l.pop() + '/' + s);
      else l.push(s);
      return l;
    }, []);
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
  QLEF.stufen = {
    akkord: akkord,
    ausToenen: ausToenen,
    trenne: trenne,
    eigene: eigene,
    leiter: leiterAus,
    bezug: bezug,
    marken: markenFuer,
    stil: FARBEN,
  };
})();
