// Bauteil Fassungen: dasselbe Stück mit anderen Tönen, so gesetzt, dass man die Notenbilder ohne Sprung austauschen kann.
//   QLEF.umschreiben(xml, orte, bild)   MusicXML mit den Tönen aus bild (siehe targets.js)
//   QLEF.setzeGemeinsam([osmd, …])      zeichnet alle Fassungen auf demselben Raster
// orte: je Spalte die Töne, wie sie in der Datei stehen: {takt, system, t (Einsatz im Takt in ganzen Noten), n, o, id}
(function () {
  var liste = (e, q) => [].slice.call(e.querySelectorAll(q));

  // Jede Note der Datei unter takt/system/einsatz/ton
  function noten(d) {
    var N = {},
      system = 0;
    liste(d, 'part').forEach(p => {
      var teiler = 1,
        zeilen = 1;
      liste(p, 'measure').forEach((m, takt) => {
        var t = 0,
          vorher = 0;
        [].forEach.call(m.children, e => {
          var wert = q => +(e.querySelector(q) || {}).textContent || 0,
            dauer = wert('duration') / teiler / 4;
          if (e.localName === 'attributes') {
            teiler = wert('divisions') || teiler;
            zeilen = Math.max(zeilen, wert('staves'));
          } else if (e.localName === 'backup') t -= dauer;
          else if (e.localName === 'forward') t += dauer;
          else if (e.localName === 'note') {
            var ab = e.querySelector('chord') ? vorher : t,
              s = e.querySelector('pitch>step');
            if (s && !e.querySelector('grace')) {
              var k = schluessel(takt, system + (wert('staff') || 1) - 1, ab, [
                'CDEFGAB'.indexOf(s.textContent),
                wert('pitch>alter'),
                wert('pitch>octave'),
              ]);
              (N[k] = N[k] || []).push(e);
            }
            vorher = ab;
            if (!e.querySelector('chord')) t += dauer;
          }
        });
      });
      system += zeilen;
    });
    return N;
  }
  function schluessel(takt, system, t, ton) {
    return [takt, system, t.toFixed(4)].concat(ton).join('/');
  }
  function zahlen(x) {
    return [QLEF.ziele.platz(x), QLEF.ziele.versetzt(x), x.o];
  }
  function setzeTon(e, x) {
    var p = e.querySelector('pitch'),
      z = zahlen(x);
    p.textContent = '';
    ['step', 'alter', 'octave'].forEach((n, i) => {
      p.appendChild(e.ownerDocument.createElementNS(p.namespaceURI, n)).textContent = i ? z[i] : 'CDEFGAB'[z[0]];
    });
    liste(e, 'accidental,tie,tied').forEach(w => w.remove());
  }
  // Richtung des Halses wählt OSMD neu, außer wenn sie zwei Stimmen auseinanderhält
  function halsFrei(e) {
    var zeile = n => (n.querySelector('staff') || {}).textContent,
      stimmen = new Set(
        liste(e.parentNode, 'note')
          .filter(n => zeile(n) === zeile(e))
          .map(n => (n.querySelector('voice') || {}).textContent),
      );
    if (stimmen.size < 2) liste(e, 'stem').forEach(s => s.remove());
  }
  function folgt(e) {
    var n = e.nextElementSibling;
    return n && n.localName === 'note' && n.querySelector('chord') ? n : null;
  }
  function entferne(e) {
    var n = !e.querySelector('chord') && folgt(e);
    if (n) {
      // Die erste Note trägt Balken und Liedtext für den ganzen Akkord
      e.querySelector('pitch').replaceWith(n.querySelector('pitch'));
      n.remove();
    } else if (e.querySelector('chord')) e.remove();
    else {
      e.querySelector('pitch').replaceWith(e.ownerDocument.createElementNS(e.namespaceURI, 'rest'));
      liste(e, 'stem,beam,tie,notations,accidental,lyric').forEach(w => w.remove());
    }
  }

  QLEF.umschreiben = function (xml, orte, bild) {
    var d = QLEF.liesXml(xml),
      N = noten(d);
    // Erst alle Noten suchen, dann ändern
    var plaetze = orte.map(s =>
      s.map(x => ({ x: x, e: x.n && (N[schluessel(x.takt, x.system, x.t, zahlen(x))] || []).shift() })),
    );
    bild.forEach((ziel, i) => {
      var P = plaetze[i].filter(p => p.e),
        gleich = ziel.length === orte[i].length && ziel.every((x, j) => x.n === orte[i][j].n && x.o === orte[i][j].o);
      if (gleich || !P.length) return;
      var frei = P.slice(),
        offen = [],
        // Ein Ton, der in der Spalte bleibt, behält seine Note und damit seine Notenzeile
        W = ziel.map(x => {
          var j = frei.findIndex(p => p.x.id === x.id);
          return j < 0 ? (offen.push(x), null) : { x: x, e: frei.splice(j, 1)[0].e };
        });
      W = W.filter(Boolean);
      offen.forEach(x => {
        if (frei.length) return W.push({ x: x, e: frei.shift().e });
        var hoehe = QLEF.ziele.hoehe,
          nah = W.slice().sort((a, b) => Math.abs(hoehe(a.x) - hoehe(x)) - Math.abs(hoehe(b.x) - hoehe(x)))[0].e,
          e = nah.cloneNode(true);
        liste(e, 'lyric,beam,notations').forEach(w => w.remove());
        if (!e.querySelector('chord'))
          e.insertBefore(d.createElementNS(e.namespaceURI, 'chord'), e.querySelector('pitch'));
        nah.after(e);
        W.push({ x: x, e: e });
      });
      W.forEach(w => {
        setzeTon(w.e, w.x);
        halsFrei(w.e);
      });
      frei.forEach(p => entferne(p.e));
    });
    return QLEF.schreibXml(d);
  };

  // ---------- Gemeinsames Raster ----------
  // Hängt sich in Inneres von OpenSheetMusicDisplay 3.0.0 ein: calculateMeasureWidthFromStaffEntries, formatMeasures, vfVoices.
  // Vor einem Wechsel der Fassung in lib/ hier zuerst prüfen: Schrittweise erklären mit data-update, ob beim Wechsel etwas springt.
  // Jede Fassung bekommt dieselben Taktbreiten, dieselben Plätze für die Noten und dieselben Höhen für die Notenzeilen.
  // Vor jeder Note bleibt so viel Platz, wie die breiteste Fassung dort braucht. Dann verrutscht nichts, wenn ein Vorzeichen dazukommt.
  // Notenschritte und Abstände sind ganze Bildpunkte, sonst sähen Köpfe und Hälse je nach Platz verschieden scharf aus.
  function groesste(l) {
    return Math.max.apply(null, l);
  }
  function takte(o) {
    return o.GraphicSheet.MeasureList.map(z => z.find(m => m && m.isVisible())).filter(Boolean);
  }
  function plaetze(m) {
    var P = new Set();
    for (var v in m.vfVoices) m.vfVoices[v].getTickables().forEach(n => P.add(n.getTickContext()));
    return [...P].sort((a, b) => a.getCurrentTick().value() - b.getCurrentTick().value());
  }
  function raster(X) {
    var g = [];
    X[0].forEach((x, i) => {
      g[i] = groesste(X.map(l => (i ? l[i] - l[i - 1] : l[0]))) + (i ? g[i - 1] : 0);
    });
    return g;
  }
  QLEF.rasterzoom = function (zoom) {
    var d = window.devicePixelRatio || 1;
    return Math.max(1, Math.round(5 * zoom * d)) / (5 * d);
  };
  QLEF.setzeGemeinsam = function (O) {
    var breite = null,
      punkte = O[0].zoom * (window.devicePixelRatio || 1),
      // platz(takt, nummer) setzt die Noten, sobald OSMD den Takt fertig hat
      platz = null;
    O.forEach(o => {
      var R = o.GraphicSheet.GetCalculator;
      if (R.rastert) return;
      R.rastert = true;
      var messen = R.calculateMeasureWidthFromStaffEntries,
        formen = R.formatMeasures;
      R.calculateMeasureWidthFromStaffEntries = function (z, b) {
        var w = messen.call(R, z, b),
          i = z.find(Boolean).parentSourceMeasure.measureListIndex;
        return R.gemeinsam ? R.gemeinsam.breite(i, w) : w;
      };
      R.formatMeasures = function () {
        takte(o).forEach((m, i) => {
          delete m.format;
          var f = m.format;
          m.format = function () {
            var e = f.apply(m, arguments);
            if (R.gemeinsam) R.gemeinsam.platz(m, i);
            return e;
          };
        });
        return formen.call(R);
      };
    });
    var rechne = () =>
        O.map(o => {
          o.sheet.pageWidth = O[0].sheet.pageWidth;
          o.EngravingRules.PageHeight = O[0].EngravingRules.PageHeight;
          var B = [],
            X = [];
          o.GraphicSheet.GetCalculator.gemeinsam = {
            breite: (i, w) => ((B[i] = w), breite ? breite[i] : w),
            platz: (m, i) => {
              if (platz) platz(m, i);
              X[i] = plaetze(m).map(c => c.getX());
            },
          };
          o.GraphicSheet.reCalculate();
          return { o: o, B: B, X: X };
        }),
      je = (E, i) => E.map(e => e.X[i]).filter(Boolean),
      E;
    O[0].render(); // legt die Breite der Seite fest
    E = rechne();
    // Breite eines Takts: die größte aller Fassungen und dazu der Platz, der nur im gemeinsamen Raster fehlt
    breite = E[0].B.map((_, i) => {
      var X = je(E, i);
      return (
        groesste(E.map(e => e.B[i])) +
        (X[0] && X[0].length ? (raster(X).pop() - groesste(X.map(x => x[x.length - 1]))) / 10 : 0)
      );
    });
    E = rechne();
    var G = E[0].X.map((x, i) => {
      if (!x || !x.length) return x;
      var X = je(E, i),
        g = raster(X),
        rand = groesste(X.map(l => l[l.length - 1])),
        a = g[0],
        b = g[g.length - 1];
      return g.map(v => (b > a ? a + ((v - a) * (rand - a)) / (b - a) : v));
    });
    var links = takte(O[0]).map(m => m.PositionAndShape.AbsolutePosition.x * 10 + m.getVFStave().getNoteStartX());
    platz = (m, i) =>
      plaetze(m).forEach((c, j) => c.setX(Math.round((links[i] + G[i][j]) * punkte) / punkte - links[i]));
    E = rechne();
    hoehen(O);
    O.forEach(o => {
      o.GraphicSheet.reCalculate = () => {};
      try {
        o.render();
      } finally {
        delete o.GraphicSheet.reCalculate;
        o.GraphicSheet.GetCalculator.gemeinsam = null;
      }
    });
  };
  // Notenzeilen und Druckzeilen so weit auseinander, wie die höchste Fassung es braucht
  function hoehen(O) {
    var S = O.map(o =>
      [].concat.apply(
        [],
        o.GraphicSheet.MusicPages.map(p => p.MusicSystems),
      ),
    );
    if (S.some(s => s.length !== S[0].length)) return;
    var ort = x => x.PositionAndShape.RelativePosition,
      rund = y => Math.ceil(y * 2 - 1e-6) / 2, // halbe Abstände sind ganze Notenschritte
      vorher = S.map(() => 0),
      y = 0,
      mehr = S.map(() => 0);
    S[0].forEach((_, i) => {
      // Erst die Notenzeilen in der Druckzeile, das macht sie vielleicht höher
      var zu = S.map(() => 0);
      S[0][i].StaffLines.forEach((_, z) => {
        var Y = rund(groesste(S.map((s, f) => ort(s[i].StaffLines[z]).y + zu[f])));
        S.forEach((s, f) => {
          zu[f] = Y - ort(s[i].StaffLines[z]).y;
          ort(s[i].StaffLines[z]).y = Y;
        });
      });
      var abstand = groesste(S.map((s, f) => ort(s[i]).y - vorher[f] + (i ? mehr[f] : 0)));
      y = rund(y + abstand);
      S.forEach((s, f) => {
        vorher[f] = ort(s[i]).y;
        ort(s[i]).y = y;
        mehr[f] = zu[f];
      });
    });
    var unten = groesste(
      O.map((o, f) => {
        var b = o.GraphicSheet.MusicPages[0].PositionAndShape;
        return b.Size.height + b.BorderTop + y - vorher[f] + mehr[f];
      }),
    );
    O.forEach(o =>
      o.GraphicSheet.MusicPages.forEach(p => {
        var b = p.PositionAndShape;
        b.Size.height = unten - b.BorderTop;
        b.calculateAbsolutePositionsRecursive(0, 0);
      }),
    );
  }
})();
