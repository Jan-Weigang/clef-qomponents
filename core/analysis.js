// Lösungsvorschläge: Welche Tonleiter passt zu diesen Tönen?
//   QLEF.analyse.tonarten(toene,vorzeichen)  Liste, beste zuerst: {name,leiter,fremd,fehlt}
//   QLEF.analyse.skala('E','moll')           ['E','F♯','G','A','H','C','D']
//   QLEF.analyse.leiter('e-mixolydisch')     {name:'E-Mixolydisch',toene:['E','F♯','G♯','A','H','C♯','D']}, unbekannt: null. Auch 'fis-moll', 'F♯ harmonisch Moll'
//   QLEF.analyse.akkord('Em')                {name:'Em',art:'Moll',halb:[0,3,7],stufen:[0,2,4],toene:['E','G','H']}, unbekannt: null. Arten in AKKORDE
// Namen lesen, für alle Aufgabentypen gleich: F♯, F# und Fis sind dasselbe, B ist B♭. Heraus kommt immer die Schreibweise mit ♯ und ♭, unbekannt: null.
//   QLEF.analyse.ton('fis') ton('Eb4')       {name:'F♯',l:3,v:1,oktave:null} (l = Platz in CDEFGAH, v = Vorzeichen)
//   QLEF.analyse.toene('E Fis G')            Liste solcher Töne. Auch '1. Stimme: E – F♯ – G (Ende)', null, wenn ein Wort kein Ton ist
//   QLEF.analyse.findeLeiter('Es ist G-Dur') {name,toene} aus einem ganzen Satz. Vier oder mehr Töne in Folge gehen vor, sonst der erste Name
//   QLEF.analyse.leiterName('E-Moll: E F♯ G A') 'E-Moll', '' wenn nur Töne dastehen
//   QLEF.analyse.dreiklang('Fism7/E')        {grund:'F♯',art:'moll',bass:'E'}, auch zu Zeichen, die akkord() nicht kennt. art: dur, moll, vermindert, uebermaessig
//   QLEF.analyse.intervall('kleine Terz')    {name,h:3,st:2,art:'kleine'} (h Halbtonschritte, st Stufe ab 0). Was offen ist, fehlt: 'Terz' ohne h, '3' ohne st
//   QLEF.analyse.bestimme(['E','G','C'])     umgekehrt aus Tönen: {grund:'C',zusatz:'',satz:'Dur',toene:['C','E','G'],schritte:[4,3]}. Nur Akkorde, die sich in Terzen schichten lassen, sonst null
//   QLEF.analyse.bestimmeSus(['D','G','A'])  dasselbe für Sus-Akkorde, auch 7sus4: {grund:'D',zusatz:'sus4',…}. G – A – D ist Gsus2 und Dsus4 zugleich: Der tiefste Ton gilt als Grundton, liegt keiner von beiden unten, ist es sus4
//   QLEF.analyse.hoehe('B♭')                 10 (Tonhöhe ohne Oktave, C = 0), nur für Namen in der Schreibweise mit ♯ und ♭
//   QLEF.analyse.platz('B♭')                 6 (Platz in CDEFGAH), ebenfalls nur für diese Schreibweise
//   QLEF.analyse.midi(31,1)                  66 (Tonhöhe zu Platz in der Notenzeile s = 7 × Oktave + Platz und Vorzeichen)
//   QLEF.analyse.mehrfach(4,5)              {name:'doppelt verminderte', nah:'verm.', h:6} für Intervalle ohne einfache Größe: nah und h sind die nächste Größe, null, wenn groesse() etwas findet
//   QLEF.analyse.stammton(5)                 'F' (Stammton zu Halbtönen über C)
//   STAMM, HALB                              'CDEFGAH' und dazu die Halbtöne über C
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
  function platz(n) {
    return L.indexOf(n[0] === 'B' ? 'H' : n[0]);
  }
  function stammton(h) {
    return L[H.indexOf(h)];
  }
  function midi(s, v) {
    return 12 * (Math.floor(s / 7) + 1) + H[s % 7] + v;
  }
  function hoehe(n) {
    var z = n.slice(1).replace(/b/g, '♭').replace(/#/g, '♯');
    return (H[platz(n)] + (z.match(/♯/g) || []).length - (z.match(/♭/g) || []).length + 12) % 12;
  }
  function skala(grund, art) {
    var i = platz(grund),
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
  // Akkorde: Zeichen hinter dem Grundton, Name, Halbtöne, Stufen (null = in Terzen geschichtet) und wie es nach „Das ist …“ heißt, wenn nicht wie der Name.
  // Mehrere Schreibweisen sind mit Leerzeichen getrennt, – = ohne Zeichen. Eine neue Akkordart gehört nur hierher.
  var AKKORDE = [
    ['– dur', 'Dur', [0, 4, 7]],
    ['m moll', 'Moll', [0, 3, 7]],
    ['° o dim', 'vermindert', [0, 3, 6], null, 'ein verminderter Dreiklang'],
    ['+ aug', 'übermäßig', [0, 4, 8], null, 'ein übermäßiger Dreiklang'],
    ['7', 'Dur mit kleiner 7', [0, 4, 7, 10], null, 'ein Dominantseptakkord'],
    ['maj7 j7', 'Dur mit großer 7', [0, 4, 7, 11], null, 'Dur mit großer Septime'],
    ['m7', 'Moll mit kleiner 7', [0, 3, 7, 10], null, 'Moll mit kleiner Septime'],
    ['m(maj7) mmaj7', 'Moll mit großer 7', [0, 3, 7, 11], null, 'Moll mit großer Septime'],
    ['m7♭5 m7b5 ø', 'halbvermindert', [0, 3, 6, 10], null, 'ein halbverminderter Septakkord'],
    ['°7 o7 dim7', 'vermindert mit 7', [0, 3, 6, 9], null, 'ein verminderter Septakkord'],
    ['+7', 'übermäßig mit kleiner 7', [0, 4, 8, 10], null, 'ein übermäßiger Dreiklang mit kleiner Septime'],
    ['+maj7', 'übermäßig mit großer 7', [0, 4, 8, 11], null, 'ein übermäßiger Dreiklang mit großer Septime'],
    ['sus2', 'sus2', [0, 2, 7], [0, 1, 4]],
    ['sus4', 'sus4', [0, 5, 7], [0, 3, 4]],
    ['7sus4', '7sus4', [0, 5, 7, 10], [0, 3, 4, 6]],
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
  // Zusatz hinter dem Stammton: Vorzeichen als Zahl. s, ses und sas gibt es nur bei As und Es
  var ZUSATZ = {
      '': 0,
      '♮': 0,
      is: 1,
      '♯': 1,
      '#': 1,
      isis: 2,
      '♯♯': 2,
      '##': 2,
      es: -1,
      s: -1,
      '♭': -1,
      b: -1,
      eses: -2,
      ses: -2,
      sas: -2,
      '♭♭': -2,
      bb: -2,
    },
    ZEICHEN = 'isis|is|eses|es|ses|sas|s(?!us)|♯♯|##|♯|#|♭♭|bb|♭|b|♮';
  function ton(text) {
    var q = new RegExp('^([A-Ha-h])(' + ZEICHEN + ')?(\\d)?$').exec((text || '').trim());
    if (!q) return null;
    var b = q[1].toUpperCase(),
      z = q[2] || '',
      v = ZUSATZ[z];
    if ((z[0] === 's' && !/[AE]/.test(b)) || (z === 'sas' && b !== 'A')) return null;
    // B ist schon H mit ♭: B und B♭ sind derselbe Ton, B♭♭ liegt einen Halbton tiefer. Bis und Bes gibt es nicht
    if (b === 'B') {
      if (z && !/^[♭b]/.test(z)) return null;
      b = 'H';
      v = v || -1;
    }
    return { name: name(b, v), l: L.indexOf(b), v: v, oktave: q[3] ? +q[3] : null };
  }
  // Alles vor einem Doppelpunkt, in Klammern und hinter „, gleiche Töne wie …“ ist freier Text
  function toene(text) {
    var w = (text || '')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/^[^]*:/, '')
      .replace(/,\s*(gleiche|leiterfremd)[^]*$/, '')
      .split(/[\s.,;|–-]+/)
      .filter(Boolean)
      .map(ton);
    return w.length && w.every(Boolean) ? w : null;
  }
  function grundton(t) {
    var x = ton(t);
    return x && x.name;
  }
  function baue(g, halb, stufen) {
    var i = platz(g),
      p = hoehe(g);
    return halb.map(function (s, k) {
      var l = L[(i + (stufen ? stufen[k] : k)) % 7];
      return name(l, ((((p + s - H[L.indexOf(l)]) % 12) + 18) % 12) - 6);
    });
  }
  function leiter(text) {
    var q = /^\s*([A-Ha-h][a-z♯#♭]*)(?:\s*-\s*|\s+)(\S.*)$/.exec(text || ''),
      g = q && grundton(q[1]),
      e =
        g &&
        LEITERN.filter(function (x) {
          return klein(x[0]) === klein(q[2]);
        })[0];
    return e ? { name: g + '-' + e[0].replace('isch-M', 'isch M'), toene: baue(g, e[1], e[2]) } : null;
  }
  function findeLeiter(text) {
    var T = '[A-H](?:' + ZEICHEN + ')?',
      q = new RegExp('(?:^|[\\s:(])(' + T + '(?:[\\s,;–-]+' + T + '){3,})(?![\\wäöüß♯♭])').exec(text),
      folge = q && toene(q[1]),
      e = null;
    if (folge)
      return {
        name: '',
        toene: folge.map(function (x) {
          return x.name;
        }),
      };
    // Name im Satz: ab jedem möglichen Grundton das längste Stück nehmen, das eine Tonleiter ist
    var name_ = /(^|[\s(„"])(?=([A-Ha-h][a-z♯#♭]{0,4}(?:\s*-\s*|\s+)[^\s,;:.()“"]+(?:\s+[^\s,;:.()“"]+)?))/g;
    while (!e && (q = name_.exec(text))) {
      for (var t = q[2]; t && !(e = leiter(t));) t = t.replace(/(^|[\s-]+)[^\s-]*$/, '');
      if (!q[0]) name_.lastIndex++;
    }
    return e;
  }
  function leiterName(text) {
    var l = findeLeiter(text || '');
    if (l && !l.name) l = leiter(text.split(':')[0]);
    return l ? l.name : '';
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
  // Alle Akkorde aus der Auswahl arten, die genau aus diesen Tonnamen bestehen. Die Schreibweise zählt
  function deutungen(namen, arten) {
    var N = namen.filter(function (n, i) {
      return namen.indexOf(n) === i;
    });
    return N.flatMap(function (g) {
      function stufe(n) {
        return (platz(n) - platz(g) + 7) % 7;
      }
      var S = N.slice().sort(function (a, b) {
          return stufe(a) - stufe(b);
        }),
        halb = S.map(function (n) {
          return (hoehe(n) - hoehe(g) + 12) % 12;
        });
      return arten
        .filter(function (x) {
          return (
            x[2].join() === halb.join() && S.map(stufe).join() === (x[3] || [0, 2, 4, 6].slice(0, S.length)).join()
          );
        })
        .map(function (e) {
          return {
            grund: g,
            zusatz: e[0].split(' ')[0].replace('–', ''),
            satz: e[4] || e[1],
            toene: S,
            schritte: halb.slice(1).map(function (h, i) {
              return h - halb[i];
            }),
          };
        });
    });
  }
  function bestimme(namen) {
    return (
      deutungen(
        namen,
        AKKORDE.filter(function (x) {
          return !x[3];
        }),
      )[0] || null
    );
  }
  function bestimmeSus(namen) {
    var D = deutungen(
      namen,
      AKKORDE.filter(function (x) {
        return /^7?sus/.test(x[0]);
      }),
    );
    return (
      D.find(function (d) {
        return d.grund === namen[0];
      }) ||
      D.find(function (d) {
        return /sus4$/.test(d.zusatz);
      }) ||
      null
    );
  }
  // Nur der Dreiklang zählt: Cmaj7, C7 und C/E sind Dur, auch Csus4. Hinter der Art dürfen nur übliche Zusätze stehen, sonst ist der Name unbekannt
  function dreiklang(text) {
    var s = /^([^/]+)(?:\/(.+))?$/.exec((text || '').trim());
    if (!s) return null;
    var bass = s[2] && grundton(s[2]),
      a = akkord(s[1]),
      q = new RegExp('^([A-H](?:' + ZEICHEN + ')?)(.*)$').exec(s[1]),
      g = q && grundton(q[1]);
    if (s[2] && !bass && !/^\d+$/.test(s[2])) return null;
    if (a)
      return {
        grund: a.toene[0],
        art: a.halb[2] === 6 ? 'vermindert' : a.halb[2] === 8 ? 'uebermaessig' : a.halb[1] === 3 ? 'moll' : 'dur',
        bass: bass || null,
      };
    var z =
      g &&
      /^(°|o|dim|ø|(?=m7[♭b]5)m|(\+|aug)|(min|mi|m(?!aj)|-))?((?:maj|sus|add|alt|[Mj+(),]|[♯#♭b-]?\d+)*)$/.exec(q[2]);
    return z
      ? { grund: g, art: z[3] ? 'moll' : z[2] ? 'uebermaessig' : z[1] ? 'vermindert' : 'dur', bass: bass || null }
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
  // Jeder Halbton über die letzte Größe hinaus zählt eins weiter: doppelt, dreifach, vierfach
  function mehrfach(st, h) {
    if (groesse(st, h)) return null;
    for (var d = 1; d < 5; d++)
      for (var v of [-d, d]) {
        var nah = groesse(st, h + v);
        if (nah)
          return { name: ['doppelt', 'dreifach', 'vierfach', 'fünffach'][d - 1] + ' ' + LANG[nah], nah: nah, h: h + v };
      }
    return null;
  }
  // Stufe, Halbtonschritte und Größe zwischen zwei Tönen aus this.toene, wie sie geschrieben sind. Die Richtung ist egal.
  function abstand(x, y) {
    var s = [x, y]
        .map(function (x) {
          return { m: x.m, s: 7 * x.oktave + platz(x.name) };
        })
        .sort(function (p, q) {
          return p.s - q.s || p.m - q.m;
        }),
      st = s[1].s - s[0].s,
      h = s[1].m - s[0].m;
    return { st: st, h: h, art: st < 8 ? groesse(st, h) : '' };
  }
  // Intervall nach Namen oder Zahl der Halbtonschritte
  var GROESSEN = {
      klein: 'kleine',
      gross: 'große',
      rein: 'reine',
      uebermaessig: 'überm.',
      ueberm: 'überm.',
      vermindert: 'verm.',
      verm: 'verm.',
    },
    LANG = { 'überm.': 'übermäßige', 'verm.': 'verminderte' };
  function intervall(text) {
    var t = (text || '').trim().toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ü/g, 'ue'),
      m;
    if (t === 'tritonus') return { name: 'Tritonus', h: 6, tritonus: true };
    if ((m = /^(\d+)\s*(hts|halbtonschritte?)?$/.exec(t)))
      return +m[1] <= 12 ? { name: m[1] + (m[1] === '1' ? ' Halbtonschritt' : ' Halbtonschritte'), h: +m[1] } : null;
    m = /^(?:([a-z]+?)(?:er?)?\.?\s+)?([a-z]+)$/.exec(t);
    if (!m) return null;
    var st = STUFEN.findIndex(function (s) {
        return s.toLowerCase().replace(/e$/, '') === m[2].replace(/e$/, '');
      }),
      art = m[1] && GROESSEN[m[1]];
    if (st < 0 || (m[1] && !art)) return null;
    if (!art) return { name: STUFEN[st], st: st };
    for (var h = 0; h <= 13; h++)
      if (groesse(st, h) === art) return { name: (LANG[art] || art) + ' ' + STUFEN[st], st: st, h: h, art: art };
    return null;
  }
  return {
    tonarten: tonarten,
    skala: skala,
    leiter: leiter,
    akkord: akkord,
    ton: ton,
    toene: toene,
    findeLeiter: findeLeiter,
    leiterName: leiterName,
    dreiklang: dreiklang,
    intervall: intervall,
    FAMILIEN: FAMILIEN,
    AKKORDE: AKKORDE,
    hoehe: hoehe,
    platz: platz,
    midi: midi,
    stammton: stammton,
    STAMM: L,
    HALB: H,
    bestimme: bestimme,
    bestimmeSus: bestimmeSus,
    name: name,
    groesse: groesse,
    mehrfach: mehrfach,
    abstand: abstand,
    STUFEN: STUFEN,
  };
})();
