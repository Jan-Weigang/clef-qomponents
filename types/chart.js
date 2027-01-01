// Tafel: Tonleitern und Akkorde mit Beschriftung, zum Zeigen und Nachschlagen. Kurze Schreibweise statt MusicXML.
//   <qlef-tafel toene="D4 E4 F4 G4 A4 B♭4 C5 D5" tonnamen merksatz></qlef-tafel>
//   <qlef-tafel toene="A4+C5+E5 F4+A4+C5 H4+D♯5+F♯5" namen="Am F H" stufen="i ♭VI II" fremd="3"></qlef-tafel>
// toene: ganze Noten mit Oktave, + verbindet die Töne eines Akkords, | ist ein Taktstrich, || ein Doppelstrich. F♮4 zeigt das Auflösungszeichen immer.
//   Ohne Taktstriche bekommt jeder Akkord einen eigenen Takt, Einzeltöne stehen in einem Takt.
// Ein Eintrag pro Spalte, * = nichts, _ = Leerzeichen:
//   namen (über den Noten), stufen (darunter), text (kleine Zeile darunter)
// Nummern von Spalten, gezählt ab 1:
//   fremd    leiterfremde Akkorde: andere Farbe und ein Kasten
//   punkte   Punkt unter der Spalte, Farbe wie die Spalte oder aus --qlef-tafel-punkt (transparent blendet ihn aus)
//   marken   eigene Markierungen des Projekts, etwa marken="moll:1,2 wechsel:4,5"
// tonnamen   Namen der Töne unter den Noten, bei Akkorden der unterste Ton
// schritte   Zeichen und Kürzel für Halbton, Ganzton und übermäßige Sekunde zwischen den Tönen
// merksatz   dazu ein Wort pro Schritt; ohne Wert wählt die Engine den passenden
// farben     eine feste Farbe pro Ton; mit Wert ("0 1 2 0") eine eigene Nummer pro Spalte
// Dazu alles von <qlef-notenblatt>, etwa abspielen und tempo.
//
// Eigene Markierungen: Einträge in QLEF.marken mit kurz und tafel. Alle Angaben in tafel sind freiwillig, Farben sind CSS-Farben.
//   QLEF.marken=[{kurz:'wechsel',name:'Halbtonwechsel',tafel:{linie:'#a9c2ff'}},
//                 {kurz:'ziel',tafel:{farbe:'#8a2be2',kasten:'#f3e8ff',rahmen:'#8a2be2',schein:'rgba(138,43,226,.1)',text:'Ziel',textfarbe:'#8a2be2'}}]
//   linie = dicker Strich unter dem Akkordnamen, schein = weiches Leuchten um den Kasten, text = Wort unter der Spalte
(function () {
  var NS = 'http://www.w3.org/2000/svg',
    STIL =
      '.noten text{font-family:var(--qlef-schrift,system-ui,sans-serif);text-anchor:middle;font-weight:700;stroke:none}.noten .spalte{color:var(--farbe);fill:var(--farbe)}' +
      '.kasten{fill:var(--qlef-tafel-kasten,color-mix(in srgb,var(--fremd) 14%,var(--papier)));stroke:var(--qlef-tafel-rahmen,var(--fremd));stroke-width:1.5}.schein{stroke:none}.noten .punkt{fill:var(--qlef-tafel-punkt,var(--farbe))}' +
      '.schritt path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}.schritt text{fill:currentColor}.schritt .kurz{font-weight:400;font-size:13px;opacity:.75}.ht{color:var(--qlef-tafel-ht,var(--akzent))}.ues{color:var(--qlef-tafel-ues,var(--hts-tafel))}',
    // Schritte nach Zahl der Halbtöne: Klasse und Kürzel
    SCHRITT = { 1: ['ht', 'HT'], 2: ['gt', 'GT'], 3: ['ues', 'ÜS'] };
  function nummern(t) {
    return (t || '')
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
  }
  function worte(t) {
    return (t || '')
      .trim()
      .split(/\s+/)
      .map(function (w) {
        return w === '*' ? '' : w.replace(/_/g, ' ');
      });
  }
  function neu(t, o, wo, text) {
    var n = document.createElementNS(NS, t);
    for (var k in o) n.setAttribute(k, o[k]);
    if (text) n.textContent = text;
    return wo.appendChild(n);
  }
  function kleinste(l) {
    return Math.min.apply(null, l);
  }
  function groesste(l) {
    return Math.max.apply(null, l);
  }

  // ---------- Kurzschreibweise in MusicXML übersetzen ----------
  function xml(text) {
    var teile = text.trim().split(/\s+/),
      striche = teile.some(function (t) {
        return /^\|/.test(t);
      }),
      akkorde = /\+/.test(text),
      takte = [[]],
      enden = [];
    teile.forEach(function (t, j) {
      if (/^\|/.test(t)) {
        enden[takte.length - 1] = t;
        if (j < teile.length - 1) takte.push([]);
        return;
      }
      if (akkorde && !striche && takte[takte.length - 1].length) takte.push([]);
      takte[takte.length - 1].push(
        t
          .split('+')
          .map(function (n, i) {
            var q = /^([A-H])([♯#♭b♮]*)(\d)$/.exec(n);
            if (!q) throw new Error('„' + n + '“ ist kein Ton. Gebraucht wird zum Beispiel F♯4.');
            var v = (q[2].match(/[♯#]/g) || []).length - (q[2].match(/[♭b]/g) || []).length;
            return (
              '<note>' +
              (i ? '<chord/>' : '') +
              '<pitch><step>' +
              (q[1] === 'H' ? 'B' : q[1]) +
              '</step><alter>' +
              v +
              '</alter><octave>' +
              q[3] +
              '</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type>' +
              (/♮/.test(q[2]) ? '<accidental>natural</accidental>' : '') +
              '</note>'
            );
          })
          .join(''),
      );
    });
    var lang = 0,
      strich = function (s) {
        return '<barline location="right"><bar-style>' + s + '</bar-style></barline>';
      };
    return (
      '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P"><part-name>P</part-name></score-part></part-list><part id="P">' +
      takte
        .map(function (t, i) {
          var zeit =
            t.length !== lang
              ? '<time print-object="no"><beats>' + 4 * t.length + '</beats><beat-type>4</beat-type></time>'
              : '';
          lang = t.length;
          return (
            '<measure number="' +
            (i + 1) +
            '"><attributes>' +
            (i ? '' : '<divisions>1</divisions><key><fifths>0</fifths></key>') +
            zeit +
            (i ? '' : '<clef><sign>G</sign><line>2</line></clef>') +
            '</attributes>' +
            t.join('') +
            (i === takte.length - 1 ? strich('light-heavy') : enden[i] === '||' ? strich('light-light') : '') +
            '</measure>'
          );
        })
        .join('') +
      '</part></score-partwise>'
    );
  }

  // Ohne QLEF.typ, weil die Werkstatt ein Stück braucht und die Tafel keins hat
  customElements.define(
    'qlef-tafel',
    class extends QLEF.Aufgabe {
      aufbau() {
        this.shadowRoot.prepend(Object.assign(document.createElement('style'), { textContent: STIL }));
      }
      hole() {
        var t = this.getAttribute('toene'),
          x;
        if (!t || !t.trim()) return this.melde('Hier fehlen die Töne, zum Beispiel toene="C4 D4 E4".');
        try {
          x = xml(t);
        } catch (e) {
          return this.melde(e.message);
        }
        this.akkorde = /\+/.test(t);
        this.marken = this.leseMarken();
        return this.lade(x);
      }
      // marken="moll:1,2 wechsel:4,5" wird zu [{n:[1,2],t:{…},name}]
      leseMarken() {
        return (this.getAttribute('marken') || '')
          .split(/\s+/)
          .filter(Boolean)
          .map(w => {
            var q = w.split(':'),
              m = (QLEF.marken || []).find(m => m.kurz === q[0]);
            if (!m || !m.tafel) {
              console.warn('qlef-tafel: Die Markierung „' + q[0] + '“ fehlt in QLEF.marken');
              return null;
            }
            return { n: nummern(q[1]), t: m.tafel, name: m.name };
          })
          .filter(Boolean);
      }
      zeichne() {
        if (!this.osmd || !this.feld.clientWidth) return;
        var R = this.osmd.EngravingRules,
          da = n => this.hasAttribute(n),
          M = k => this.marken.some(m => m.t[k]),
          oben = da('namen') ? 4.2 + (M('schein') ? 1.6 : 0) : 1,
          unten =
            (da('stufen') ? 3 : 0) +
            (da('punkte') || da('text') || M('text') ? 2.6 : 0) +
            (da('tonnamen') ? 3 : 0) +
            (da('merksatz') ? 6 : da('schritte') ? 4 : 0);
        R.RenderMeasureNumbers = false;
        R.StretchLastSystemLine = true;
        R.PageTopMargin = oben;
        R.PageBottomMargin = 1 + unten + (M('schein') ? 1 : 0);
        R.MinSkyBottomDistBetweenSystems = R.MinimumDistanceBetweenSystems = oben + unten + 2;
        super.zeichne();
      }
      mitNamen(text) {
        return text;
      } // Tonnamen stehen hier als Beschriftung, nicht als Liedtext

      // ---------- Beschriften ----------
      gezeichnet() {
        var svg = this.feld.querySelector('svg'),
          S = [],
          W = n => (this.hasAttribute(n) ? worte(this.getAttribute(n)) : []),
          fremd = nummern(this.getAttribute('fremd')),
          punkte = nummern(this.getAttribute('punkte')),
          namen = W('namen'),
          stufen = W('stufen'),
          text = W('text');
        if (!svg) return;
        this.toene.forEach(x => {
          var s = S[S.length - 1];
          if (s && Math.abs(s[0].t - x.t) < 1e-6) s.push(x);
          else S.push([x]);
        });
        var hinten = neu('g', {}, svg),
          vorn = neu('g', {}, svg),
          farben = this.farbnummern(S);
        svg.insertBefore(hinten, svg.firstChild);
        // Oberkante und Unterkante jeder Druckzeile
        var rand = {},
          reihe = S.map(s => this.zeile(s[0]));
        S.forEach((s, i) => {
          var r = (rand[reihe[i]] = rand[reihe[i]] || { o: 1e9, u: -1e9 }),
            linien = [].map
              .call(s[0].el.closest('.vf-measure').querySelectorAll('.vf-stave path'), p => p.getBBox())
              .filter(b => b.width > 5 && b.height < 1)
              .map(b => b.y);
          s.forEach(x => {
            var b = x.el.getBBox();
            r.o = kleinste([r.o, b.y].concat(linien));
            r.u = groesste([r.u, b.y + b.height].concat(linien));
          });
        });
        var X = S.map(s => {
          var b = s[0].kopf.getBBox();
          return b.x + b.width / 2;
        });
        S.forEach((s, i) => {
          var n = i + 1,
            r = rand[reihe[i]],
            F = fremd.indexOf(n) >= 0,
            M = this.marken.filter(m => m.n.indexOf(n) >= 0),
            wert = k => M.reduce((a, m) => m.t[k] || a, ''),
            y = r.u,
            feld = [],
            farbe =
              wert('farbe') ||
              (farben
                ? 'hsl(' + ((280 + (132 / Math.max(1, groesste(farben))) * farben[i]) % 360) + ' 85% var(--tonhell))'
                : this.akkorde
                  ? F
                    ? 'var(--fremd)'
                    : 'var(--eigen)'
                  : 'currentColor'),
            setze = (t, gross, y, c) => {
              var e = neu('text', { x: X[i], y: y, 'font-size': gross, 'class': 'spalte' }, vorn, t);
              e.style.setProperty('--farbe', c || farbe);
              feld.push(e);
            },
            schreib = (t, gross, h, c) => {
              y += h;
              if (t) setze(t, gross, y, c);
            };
          if (farbe !== 'currentColor')
            s.forEach(x => {
              x.el.classList.add('spalte');
              x.el.style.setProperty('--farbe', farbe);
            });
          if (namen[i]) setze(namen[i], 21, r.o - 16);
          if (this.hasAttribute('tonnamen')) schreib(s[0].name, 18, 26);
          if (stufen.length) schreib(stufen[i], 20, 28);
          if (wert('text')) schreib(wert('text'), 18, 22, wert('textfarbe'));
          else if (text.length) schreib(text[i], 18, 24);
          if (punkte.indexOf(n) >= 0)
            neu('circle', { cx: X[i], cy: y + 20, r: 6.5, 'class': 'spalte punkt' }, vorn).style.setProperty(
              '--farbe',
              farbe,
            );
          if (wert('linie')) {
            var w = Math.max(24, namen[i] ? feld[0].getBBox().width : 0);
            neu('rect', { x: X[i] - w / 2, y: r.o - 11, width: w, height: 4.5 }, vorn).style.fill = wert('linie');
          }
          if (F || wert('kasten') || wert('rahmen') || wert('schein')) {
            var B = s.map(x => x.el.getBBox()).concat(feld.map(t => t.getBBox())),
              x0 = kleinste(B.map(b => b.x)) - 8,
              x1 = groesste(B.map(b => b.x + b.width)) + 8,
              y0 = kleinste(B.map(b => b.y)) - 3,
              y1 = groesste(B.map(b => b.y + b.height)) + 3,
              k = (g, c) =>
                neu(
                  'rect',
                  { x: x0 - g, y: y0 - g, width: x1 - x0 + 2 * g, height: y1 - y0 + 2 * g, rx: 4 + g, 'class': c },
                  hinten,
                );
            // Schein aus gestaffelten Flächen, damit er auch im Druck erscheint
            if (wert('schein'))
              [5, 4, 3, 2, 1].forEach(g => {
                k(1.6 * g, 'schein').style.fill = wert('schein');
              });
            var K = k(0, 'kasten');
            K.style.fill = wert('kasten');
            K.style.stroke = wert('rahmen');
          }
        });
        this.maleSchritte(S, X, reihe, rand, vorn);
      }
      // null = keine eigenen Farben. Ohne Wert bekommt jeder neue Ton die nächste Nummer.
      farbnummern(S) {
        if (!this.hasAttribute('farben')) return null;
        var l = nummern(this.getAttribute('farben')),
          da = [];
        return S.map((s, i) => {
          if (l.length) return l[i] || 0;
          var p = s[0].m % 12;
          if (da.indexOf(p) < 0) da.push(p);
          return da.indexOf(p);
        });
      }
      // Zwischen den Tönen. Am Zeilenumbruch fehlt der Platz, dort entfällt das Zeichen.
      maleSchritte(S, X, reihe, rand, vorn) {
        if (this.akkorde || (!this.hasAttribute('merksatz') && !this.hasAttribute('schritte'))) return;
        var H = S.slice(1).map((s, i) => s[0].m - S[i][0].m),
          satz = (this.getAttribute('merksatz') || '').trim(),
          W = !this.hasAttribute('merksatz') ? [] : satz ? worte(satz) : QLEF.merksatz(H),
          tief =
            (this.hasAttribute('tonnamen') ? 26 : 0) +
            (this.hasAttribute('stufen') ? 28 : 0) +
            (this.hasAttribute('text') ? 24 : 0) +
            10,
          T = [];
        H.forEach((h, i) => {
          var q = SCHRITT[Math.abs(h)];
          if (!q || reihe[i] !== reihe[i + 1]) return;
          var a = X[i] + 5,
            c = X[i + 1] - 5,
            m = (a + c) / 2,
            y = rand[reihe[i]].u + tief,
            g = neu('g', { 'class': 'schritt ' + q[0] }, vorn);
          neu(
            'path',
            {
              d:
                q[0] === 'ht'
                  ? 'M' + a + ' ' + y + 'L' + m + ' ' + (y + 15) + 'L' + c + ' ' + y
                  : q[0] === 'ues'
                    ? 'M' + a + ' ' + y + 'C' + a + ' ' + (y + 20) + ' ' + c + ' ' + (y + 20) + ' ' + c + ' ' + y
                    : 'M' + a + ' ' + y + 'v13H' + c + 'v-13',
            },
            g,
          );
          if (W[i]) T.push(neu('text', { x: m, y: y + 33, 'font-size': 15 }, g, W[i]));
          neu('text', { x: m, y: y + (W.length ? 49 : 31), 'class': 'kurz' }, g, q[1]);
        });
        // Alle Wörter gleich groß und nur so klein wie nötig
        var klein = 1,
          B = T.map(t => {
            var b = t.getBBox();
            return { b: b.width, m: b.x + b.width / 2, y: b.y };
          });
        B.forEach((b, j) => {
          var v = B[j - 1];
          if (v && Math.abs(v.y - b.y) < 1) klein = Math.min(klein, (b.m - v.m - 4) / ((b.b + v.b) / 2));
        });
        T.forEach(t => t.setAttribute('font-size', Math.max(9, 15 * klein)));
      }

      // ---------- Antippen: Ein Akkord klingt immer ganz, und die Klaviatur zeigt nur ihn ----------
      getippt(x) {
        if (this.akkorde) this.moment(this.imMoment(x.t));
        else super.getippt(x);
      }
      klingt(l) {
        if (this.akkorde && l.length) {
          l = this.imMoment(l[0].t);
          this.zuletzt = l[0].t;
          this.markiere();
        }
        super.klingt(l);
      }
      // Ein angetippter Akkord erscheint immer auf der Klaviatur, eine Tonleiter nur mit tonvorrat
      get zeigtTonvorrat() {
        return !!this.akkorde || super.zeigtTonvorrat;
      }
      markiere() {
        if (!this.akkorde || !this.toene.length) return super.markiere();
        if (this.zuletzt === undefined) return; // noch nichts angetippt: Die Töne zu bestimmen kann die Aufgabe sein
        var alle = this.toene,
          t = this.zuletzt;
        this.toene = alle.filter(x => x.t === t);
        try {
          super.markiere();
        } finally {
          this.toene = alle;
        }
      }
    },
  );
})();
