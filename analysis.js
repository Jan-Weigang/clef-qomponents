// Lösungsvorschläge: Welche Tonleiter passt zu diesen Tönen?
//   QLEF.analyse.tonarten(toene,vorzeichen)  Liste, beste zuerst: {name,leiter,fremd,fehlt}
//   QLEF.analyse.skala('E','moll')           ['E','F♯','G','A','H','C','D']
//   QLEF.analyse.leiter('e-mixolydisch')     {name:'E-Mixolydisch',toene:['E','F♯','G♯','A','H','C♯','D']}, unbekannt: null. Auch 'fis-moll', 'F♯ harmonisch Moll'
//   QLEF.analyse.akkord('Em')                {name:'Em',art:'Moll',halb:[0,3,7],stufen:[0,2,4],toene:['E','G','H']}, unbekannt: null. Arten in AKKORDE
//   QLEF.analyse.hoehe('B♭')                 10 (Tonhöhe ohne Oktave, C = 0)
//   QLEF.analyse.groesse(2,3)                'kleine' (Größe zu Stufe ab 0 und Halbtonschritten, '' wenn es sie nicht gibt), STUFEN[2] = 'Terz'
// Es sind Vorschläge nach Regeln, kein Gehör: Blue Notes, Modi und mehrdeutige Stellen muss die Lehrkraft prüfen.
QLEF.analyse = (function () {
  var L = 'CDEFGAH',
    H = [0, 2, 4, 5, 7, 9, 11],
    ARTEN = {
      dur: ['Dur', [0, 2, 4, 5, 7, 9, 11]],
      moll: ['Moll', [0, 2, 3, 5, 7, 8, 10]],
      'harmonisch-moll': ['harmonisch Moll', [0, 2, 3, 5, 7, 8, 11]],
    };
  // H und B♭: das deutsche H ist der Stammton
  function name(l, v) {
    return (l === 'H' && v < 0 ? 'B' : l) + (v < 0 ? '♭' : '♯').repeat(Math.abs(v));
  }
  function hoehe(n) {
    var z = n.slice(1).replace(/b/g, '♭').replace(/#/g, '♯'),
      l = n[0] === 'B' ? 'H' : n[0];
    return (H[L.indexOf(l)] + (z.match(/♯/g) || []).length - (z.match(/♭/g) || []).length + 12) % 12;
  }
  function skala(grund, art) {
    var i = L.indexOf(grund[0] === 'B' ? 'H' : grund[0]),
      g = hoehe(grund);
    return ARTEN[art][1].map(function (s, k) {
      var l = L[(i + k) % 7],
        v = ((((g + s - H[L.indexOf(l)]) % 12) + 18) % 12) - 6;
      return name(l, v);
    });
  }
  // ---------- Nachschlagen nach Namen ----------
  // Tonleiterfamilien: Schritte in Halbtönen und die Namen der Modi ab jeder Stufe. Auch das Modi-Rad liest hier.
  var FAMILIEN = {
    kirche: {
      schritte: [2, 2, 1, 2, 2, 2, 1],
      modi: ['Ionisch', 'Dorisch', 'Phrygisch', 'Lydisch', 'Mixolydisch', 'Äolisch', 'Lokrisch'],
    },
    'harmonisch-moll': {
      schritte: [2, 1, 2, 2, 1, 3, 1],
      modi: [
        'harmonisch-Moll',
        'Lokrisch ♮6',
        'Ionisch ♯5',
        'Dorisch ♯4',
        'Phrygisch-Dominant',
        'Lydisch ♯2',
        'Ultralokrisch',
      ],
    },
  };
  // Weitere Tonleitern: Name, Halbtöne über dem Grundton und, wenn Stufen fehlen, die Stufen (0 = Grundton). Neue einfach hier dazuschreiben.
  var LEITERN = [
    ['Dur', ARTEN.dur[1]],
    ['Moll', ARTEN.moll[1]],
    ['melodisch-Moll', [0, 2, 3, 5, 7, 9, 11]],
    ['Dur-Pentatonik', [0, 2, 4, 7, 9], [0, 1, 2, 4, 5]],
    ['Moll-Pentatonik', [0, 3, 5, 7, 10], [0, 2, 3, 4, 6]],
  ];
  Object.keys(FAMILIEN).forEach(function (f) {
    var F = FAMILIEN[f];
    F.modi.forEach(function (n, m) {
      var h = 0;
      LEITERN.push([
        n,
        F.schritte.map(function (_, i) {
          var x = h;
          h += F.schritte[(m + i) % 7];
          return x;
        }),
      ]);
    });
  });
  // Akkorde: Zeichen hinter dem Grundton, Name, Halbtöne und Stufen. Mehrere Schreibweisen sind mit Leerzeichen getrennt, – = ohne Zeichen.
  var AKKORDE = [
    ['– dur', 'Dur', [0, 4, 7]],
    ['m moll', 'Moll', [0, 3, 7]],
    ['° o dim', 'vermindert', [0, 3, 6]],
    ['+ aug', 'übermäßig', [0, 4, 8]],
    ['7', 'Dur mit kleiner 7', [0, 4, 7, 10]],
    ['maj7 j7', 'Dur mit großer 7', [0, 4, 7, 11]],
    ['m7', 'Moll mit kleiner 7', [0, 3, 7, 10]],
    ['ø m7♭5 m7b5', 'halbvermindert', [0, 3, 6, 10]],
    ['°7 o7 dim7', 'vermindert mit 7', [0, 3, 6, 9]],
    ['sus2', 'sus2', [0, 2, 7], [0, 1, 4]],
    ['sus4', 'sus4', [0, 5, 7], [0, 3, 4]],
    ['6', 'Dur mit 6', [0, 4, 7, 9], [0, 2, 4, 5]],
    ['m6', 'Moll mit 6', [0, 3, 7, 9], [0, 2, 4, 5]],
  ];
  function klein(t) {
    return t
      .toLowerCase()
      .replace(/[-\s]+/g, ' ')
      .replace(/^natürlich(es)? /, '')
      .trim();
  }
  // 'fis', 'F♯', 'Es' oder 'b' wird zum Tonnamen, sonst null. B allein ist B♭.
  function grundton(t) {
    var q = /^([A-H])(is|es|s|♯|#|♭|b)?$/.exec(t[0].toUpperCase() + t.slice(1));
    if (!q || (q[2] === 's' && !/[AE]/.test(q[1])) || (q[1] === 'B' && /is|es|♯|#/.test(q[2] || ''))) return null;
    return name(q[1] === 'B' ? 'H' : q[1], q[1] === 'B' ? -1 : !q[2] ? 0 : /is|♯|#/.test(q[2]) ? 1 : -1);
  }
  function baue(g, halb, stufen) {
    var i = L.indexOf(g[0] === 'B' ? 'H' : g[0]),
      p = hoehe(g);
    return halb.map(function (s, k) {
      var l = L[(i + (stufen ? stufen[k] : k)) % 7];
      return name(l, ((((p + s - H[L.indexOf(l)]) % 12) + 18) % 12) - 6);
    });
  }
  function leiter(text) {
    var q = /^\s*([A-Ha-h](?:is|es|s|♯|#|♭|b)?)(?:\s*-\s*|\s+)(\S.*)$/.exec(text),
      g = q && grundton(q[1]),
      e =
        g &&
        LEITERN.filter(function (x) {
          return klein(x[0]) === klein(q[2]);
        })[0];
    return e ? { name: g + '-' + e[0].replace('isch-M', 'isch M'), toene: baue(g, e[1], e[2]) } : null;
  }
  function akkord(text) {
    var q = /^([A-Ha-h](?:is|es|s(?!us)|♯|#|♭|b)?)(-?)(.*)$/.exec(text.trim());
    if (!q || (!q[2] && /[a-h]/.test(text.trim()[0]))) return null;
    var g = grundton(q[1]),
      art = q[2] ? q[3].toLowerCase() : q[3] || '–',
      e =
        g &&
        (!q[2] || /^(dur|moll)$/.test(art)) &&
        AKKORDE.filter(function (x) {
          return x[0].split(' ').indexOf(art) >= 0;
        })[0];
    return e
      ? {
          name: g + e[0].split(' ')[0].replace('–', ''),
          art: e[1],
          halb: e[2],
          stufen: e[3] || [0, 2, 4, 6].slice(0, e[2].length),
          toene: baue(g, e[2], e[3] || [0, 2, 4, 6]),
        }
      : null;
  }
  function zeichen(s) {
    return s.join('').replace(/[^♯♭]/g, '').length;
  }
  // Alle Tonarten einmal vorbereiten; bei gleichem Klang (Cis/Des) die Schreibweise mit weniger Vorzeichen
  var ALLE = [];
  Object.keys(ARTEN).forEach(function (art) {
    for (var p = 0; p < 12; p++) {
      var wahl = [];
      'CDEFGAH'.split('').forEach(function (l) {
        [-1, 0, 1].forEach(function (v) {
          var n = name(l, v);
          if (hoehe(n) === p) wahl.push(skala(n, art));
        });
      });
      wahl.sort(function (a, b) {
        return zeichen(a) - zeichen(b);
      });
      wahl
        .filter(function (s) {
          return zeichen(s) === zeichen(wahl[0]);
        })
        .forEach(function (s) {
          ALLE.push({ name: s[0] + '-' + ARTEN[art][0], art: art, leiter: s, pc: s.map(hoehe) });
        });
    }
  });
  function quint(s, art) {
    var p = hoehe(s[0]) + (art === 'dur' ? 0 : 3),
      k = (p * 7) % 12;
    return k > 6 ? k - 12 : k;
  } // Vorzeichen der Tonart: Kreuze positiv, B negativ
  function tonarten(toene, vorzeichen) {
    var T = toene.filter(function (x) {
      return !x.pause && !x.schlag;
    });
    if (!T.length) return [];
    var dauer = {},
      summe = 0,
      namen = {};
    T.forEach(function (x) {
      var p = x.m % 12;
      dauer[p] = (dauer[p] || 0) + x.d;
      summe += x.d;
      namen[x.name] = 1;
    });
    var letzter =
      T.reduce(function (a, b) {
        return b.t > a.t || (b.t === a.t && b.m < a.m) ? b : a;
      }).m % 12;
    return (
      ALLE.map(function (k) {
        var in_ = 0,
          fehlt = k.pc.filter(function (p) {
            return !dauer[p];
          }).length,
          fremd = Object.keys(namen).filter(function (n) {
            return k.pc.indexOf(hoehe(n)) < 0;
          }),
          anders = Object.keys(namen).filter(function (n) {
            return k.pc.indexOf(hoehe(n)) >= 0 && k.leiter.indexOf(n) < 0;
          }).length;
        k.pc.forEach(function (p) {
          in_ += dauer[p] || 0;
        });
        var punkte =
          4 * (1 - in_ / summe) +
          0.04 * fehlt +
          0.05 * anders +
          (k.art === 'harmonisch-moll' ? 0.03 : 0) -
          0.2 * (letzter === k.pc[0]) -
          (0.4 * (dauer[k.pc[0]] || 0)) / summe -
          (0.2 * (dauer[k.pc[4]] || 0)) / summe -
          (vorzeichen && quint(k.leiter, k.art) === (Math.abs(vorzeichen) === 6 ? 6 : vorzeichen) ? 0.2 : 0);
        return {
          name: k.name,
          art: k.art,
          leiter: k.leiter,
          fremd: fremd,
          fehlt: k.leiter.filter(function (n) {
            return !dauer[hoehe(n)];
          }),
          punkte: punkte,
        };
      })
        .sort(function (a, b) {
          return a.punkte - b.punkte;
        })
        // Cis-Moll und Des-Moll klingen gleich: nur die besser passende Schreibweise behalten
        .filter(function (k, i, A) {
          return (
            A.findIndex(function (x) {
              return x.art === k.art && hoehe(x.leiter[0]) === hoehe(k.leiter[0]);
            }) === i
          );
        })
    );
  }
  // Intervalle: Stufe aus den Stammtönen (0 = Prime), Größe aus den Halbtonschritten
  var STUFEN = ['Prime', 'Sekunde', 'Terz', 'Quarte', 'Quinte', 'Sexte', 'Septime', 'Oktave'],
    REIN = [0, 5, 7, 12],
    GROSS = [0, 2, 4, 5, 7, 9, 11, 12];
  function groesse(st, h) {
    var d = h - GROSS[st];
    return (
      (REIN.indexOf(GROSS[st]) >= 0
        ? { '-1': 'verm.', 0: 'reine', 1: 'überm.' }
        : { '-2': 'verm.', '-1': 'kleine', 0: 'große', 1: 'überm.' })[d] || ''
    );
  }
  // Stufe, Halbtonschritte und Größe zwischen zwei Tönen aus this.toene, wie sie geschrieben sind. Die Richtung ist egal.
  function abstand(x, y) {
    var s = [x, y]
        .map(function (x) {
          return { m: x.m, s: 7 * x.oktave + 'CDEFGAH'.indexOf(x.name[0] === 'B' ? 'H' : x.name[0]) };
        })
        .sort(function (p, q) {
          return p.s - q.s || p.m - q.m;
        }),
      st = s[1].s - s[0].s,
      h = s[1].m - s[0].m;
    return { st: st, h: h, art: st < 8 ? groesse(st, h) : '' };
  }
  return {
    tonarten: tonarten,
    skala: skala,
    leiter: leiter,
    akkord: akkord,
    FAMILIEN: FAMILIEN,
    AKKORDE: AKKORDE,
    hoehe: hoehe,
    name: name,
    groesse: groesse,
    abstand: abstand,
    STUFEN: STUFEN,
  };
})();
