// Bauteil Ziele: Aus „1:Em“ wird der Weg dorthin. Rechnet nur mit Tönen, weiß nichts von Noten auf dem Bildschirm.
//   QLEF.ziele(bild, '1:Em/H 3:G4+H4+D5')   {bilder: […], namen: {1: 'Em/H'}, spalten: [1, 3], fehler: ''}
// Ein Bild ist eine Liste von Spalten, jede Spalte eine Liste von Tönen {n: 'F♯', o: 4, id: 7} von unten nach oben. Spalten zählen ab 1.
// bilder: Zwischenbilder und zuletzt das Ziel. Behält ein Ton seine id, ist er derselbe und wandert, neue Töne haben eine neue id.
// Ein Ziel heißt „spalten:was“:
//   1:Em        Akkord in Grundstellung, 1:Em/H mit H im Bass. Es gilt die enge Lage, für die sich die Töne am wenigsten bewegen
//   1:E4+H4+G5  genau diese Töne
//   1-8:F-Dur   Tonleiter vom Grundton bis zur Oktave. Liegt der neue Grundton schon in der alten, wandert ein Ton nach dem anderen
(function () {
  var A = QLEF.analyse,
    HALB = [0, 2, 4, 5, 7, 9, 11];
  function platz(x) {
    return 'CDEFGAH'.indexOf(x.n[0] === 'B' ? 'H' : x.n[0]);
  }
  function versetzt(x) {
    return (x.n.match(/♯/g) || []).length - (x.n.match(/♭/g) || []).length;
  }
  function hoehe(x) {
    return 12 * x.o + HALB[platz(x)] + versetzt(x);
  }
  function weit(a, b) {
    return Math.abs(hoehe(a) - hoehe(b));
  }
  function ton(text) {
    var q = /^(.+?)(\d)$/.exec(text),
      t = q && A.ton(q[1]);
    return t ? { n: t.name, o: +q[2] } : null;
  }
  // Namen der Reihe nach aufsteigend schreiben, der erste in Oktave o
  function aufwaerts(namen, o) {
    var alt = -1;
    return namen.map(function (n) {
      var x = { n: n, o: o };
      if (platz(x) <= alt) x.o = ++o;
      alt = platz(x);
      return x;
    });
  }
  // Zu jedem neuen Ton der alte, aus dem er wird: gleicher Name zuerst, sonst der nächste. null = kommt dazu
  function paare(alt, neu) {
    var frei = alt.slice(),
      nimm = function (x, l) {
        var k = l.slice().sort(function (a, b) {
          return weit(a, x) - weit(b, x);
        })[0];
        if (k) frei.splice(frei.indexOf(k), 1);
        return k || null;
      },
      P = neu.map(function (x) {
        return nimm(
          x,
          frei.filter(function (y) {
            return y.n === x.n;
          }),
        );
      });
    return P.map(function (p, i) {
      return p || nimm(neu[i], frei);
    });
  }
  // Die Lage, bei der sich die Töne insgesamt am wenigsten bewegen
  function naechste(alt, namen) {
    return [0, 1, 2, 3, 4, 5, 6, 7]
      .map(function (o) {
        var neu = aufwaerts(namen, o);
        return {
          neu: neu,
          weg: paare(alt, neu).reduce(function (s, p, i) {
            return s + (p ? weit(p, neu[i]) : 0);
          }, 0),
        };
      })
      .sort(function (a, b) {
        return a.weg - b.weg;
      })[0].neu;
  }
  function erbe(alt, neu, id) {
    paare(alt, neu).forEach(function (p, i) {
      neu[i].id = p ? p.id : id();
    });
    return neu;
  }
  // „Em/H“ → {name, toene} mit dem Basston vorn, null wenn unbekannt
  function klang(text) {
    var q = text.split('/'),
      a = A.akkord(q[0]),
      b = q[1] && A.ton(q[1]);
    if (!a || q.length > 2 || (q.length > 1 && !b)) return null;
    var i = b ? a.toene.indexOf(b.name) : 0;
    return {
      name: a.name + (b ? '/' + b.name : ''),
      toene: i < 0 ? [b.name].concat(a.toene) : a.toene.slice(i).concat(a.toene.slice(0, i)),
    };
  }
  function tonleiter(L, T, id) {
    var S = L.map(function (s) {
      return s[0];
    });
    if (
      L.some(function (s, i) {
        return s.length !== 1 || (i && hoehe(s[0]) <= hoehe(L[i - 1][0]));
      }) ||
      S.length !== T.length + 1 ||
      hoehe(S[T.length]) - hoehe(S[0]) !== 12
    )
      return null;
    // Die Oktave oben ist kein eigener Ton, sie wiederholt nur den Grundton
    var n = T.length,
      oktave = S[n].id,
      alt = S.slice(0, n),
      ziel = naechste(alt, T),
      erster = alt.indexOf(paare(alt, ziel)[0]),
      hoch = hoehe(ziel[0]) > hoehe(alt[0]),
      schritte = !erster ? 0 : hoch ? erster : n - erster,
      bilder = [],
      spalten = function (l) {
        return l.concat({ n: l[0].n, o: l[0].o + 1, id: oktave }).map(function (x) {
          return [x];
        });
      };
    for (var i = 1, z = alt; i < schritte; i++) {
      var x = hoch ? z[0] : z[n - 1],
        y = { n: x.n, o: x.o + (hoch ? 1 : -1), id: x.id };
      z = hoch ? z.slice(1).concat(y) : [y].concat(z.slice(0, -1));
      bilder.push(spalten(z));
    }
    return bilder.concat([spalten(erbe(alt, ziel, id))]);
  }

  QLEF.ziele = function (bild, text) {
    var aus = { bilder: [], namen: {}, spalten: [], fehler: '' },
      hoechste = Math.max.apply(
        null,
        [].concat.apply([0], bild).map(function (x) {
          return x.id || 0;
        }),
      ),
      id = function () {
        return ++hoechste;
      },
      setze = function (b, ab, l) {
        return b.slice(0, ab).concat(l, b.slice(ab + l.length));
      };
    (text || '')
      .split(/\s+/)
      .filter(Boolean)
      .forEach(function (t) {
        var q = /^(\d+)(?:-(\d+))?:(.+)$/.exec(t),
          fehler = function (warum) {
            aus.fehler = aus.fehler || '„' + t + '“: ' + warum;
          };
        if (!q) return fehler('erwartet wird etwa „1:Em“, „1:E4+H4+G5“ oder „1-8:F-Dur“');
        var ab = q[1] - 1,
          bis = +(q[2] || q[1]),
          was = q[3],
          jetzt = aus.bilder[aus.bilder.length - 1] || bild,
          L = jetzt.slice(ab, bis);
        if (ab < 0 || bis <= ab || bis > bild.length) return fehler('diese Spalte gibt es nicht');
        if (
          L.some(function (s) {
            return s.some(function (x) {
              return !x.n;
            });
          })
        )
          return fehler('hier stehen Noten ohne Tonhöhe');
        var einzeln = L.length === 1 && L[0].length === 1 && ton(was),
          leiter = L.length > 1 && A.leiter(was),
          neu;
        if (leiter) {
          var W = tonleiter(L, leiter.toene, id);
          if (!W) return fehler('dafür braucht es eine aufsteigende Tonleiter vom Grundton bis zur Oktave');
          neu = W.map(function (l) {
            return setze(jetzt, ab, l);
          });
        } else if (einzeln || was.indexOf('+') > 0) {
          var T = was.split('+').map(ton);
          if (T.indexOf(null) >= 0) return fehler('unbekannter Ton');
          T.sort(function (a, b) {
            return hoehe(a) - hoehe(b);
          });
          neu = [
            setze(
              jetzt,
              ab,
              L.map(function (s) {
                return erbe(
                  s,
                  T.map(function (x) {
                    return { n: x.n, o: x.o };
                  }),
                  id,
                );
              }),
            ),
          ];
        } else {
          var k = klang(was);
          if (!k) return fehler('unbekannter Akkord oder unbekannte Tonleiter');
          neu = [
            setze(
              jetzt,
              ab,
              L.map(function (s, i) {
                // Verdoppelte Töne bleiben verdoppelt
                var N = k.toene.slice(),
                  mehr =
                    s.length -
                    new Set(
                      s.map(function (x) {
                        return x.n;
                      }),
                    ).size;
                for (var j = 0; j < mehr; j++) N.push(N[j]);
                aus.namen[ab + i + 1] = k.name;
                return erbe(s, naechste(s, N), id);
              }),
            ),
          ];
        }
        for (var i = ab + 1; i <= bis; i++) if (aus.spalten.indexOf(i) < 0) aus.spalten.push(i);
        // Akkorde und Töne wandern zusammen, erst mehrere Tonleitern nacheinander brauchen weitere Bilder
        if (neu.length === 1 && aus.bilder.length) aus.bilder[aus.bilder.length - 1] = neu[0];
        else aus.bilder = aus.bilder.concat(neu);
      });
    return aus;
  };
  QLEF.ziele.hoehe = hoehe;
  QLEF.ziele.versetzt = versetzt;
  QLEF.ziele.platz = platz;
})();
