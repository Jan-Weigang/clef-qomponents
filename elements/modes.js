// Aufgabentyp „Erkunden“: Modi-Rad.
//   <qlef-modi skala="kirche" grundton="A♭" modus="Dorisch"></qlef-modi>
//     Rad mit dem Merksatz: drehen wählt den Modus, Noten und Schritte stehen darunter. Beim Drehen laufen sie als Band mit, genau so weit wie das Rad.
// Attribute in der README. Fehlt in der Werkstatt, weil es kein Stück zum Hinterlegen gibt. Gemeinsames mit <qlef-intervall> in core/explore.js.
(function () {
  var ton = QLEF.Erkunden.ton,
    xml = QLEF.Erkunden.xml;
  var el = (wo, tag, attribute, text) => QLEF.neuSvg(tag, attribute, wo, text);

  // S Schritte in Halbtönen, W Merksatz, M Namen der Modi, K Kurznamen für die Radmitte, T Erklärungen, G Grundton
  var SKALEN = {
    'kirche': {
      G: 'A♭',
      S: QLEF.analyse.FAMILIEN.kirche.schritte,
      W: ['Gustav', 'Gans', 'hat', 'ganz', 'goldenes', 'gelocktes', 'Haar'],
      M: QLEF.analyse.FAMILIEN.kirche.modi,
      T: [
        'Entspricht der Dur-Tonleiter.',
        'Wie natürlich Moll, aber mit großer 6.',
        'Wie natürlich Moll, aber mit kleiner 2.',
        'Wie Dur, aber mit übermäßiger 4.',
        'Wie Dur, aber mit kleiner 7.',
        'Entspricht der natürlichen Moll-Tonleiter.',
        'Wie natürlich Moll, aber mit kleiner 2 und verminderter 5.',
      ],
    },
    'harmonisch-moll': {
      G: 'F',
      S: QLEF.analyse.FAMILIEN['harmonisch-moll'].schritte,
      W: ['Gierige', 'Hamster', 'genießen', 'ganze', 'Haselnüsse', 'übermäßig', 'hastig'],
      M: QLEF.analyse.FAMILIEN['harmonisch-moll'].modi,
      K: ['harm. Moll', 'Lokrisch ♮6', 'Ionisch ♯5', 'Dorisch ♯4', 'Phryg.-Dom.', 'Lydisch ♯2', 'Ultralokrisch'],
      T: [
        'Wie natürlich Moll, aber mit großer 7.',
        'Wie Lokrisch, aber mit großer 6.',
        'Wie Ionisch (Dur), aber mit übermäßiger 5.',
        'Wie Dorisch, aber mit übermäßiger 4.',
        'Wie Phrygisch, aber mit großer 3.',
        'Wie Lydisch, aber mit übermäßiger 2.',
        'Wie Lokrisch, aber mit verminderter 4 und verminderter 7.',
      ],
    },
  };
  // Zeichen für 1 bis 3 Halbtöne im Rad
  var FORM = { 1: 'M-17 -126L0 -106L17 -126', 2: 'M-17 -124V-108H17V-124', 3: 'M-19 -126C-19 -100 19 -100 19 -126' },
    WINKEL = 360 / 7;
  var STIL_MODI =
    'p{margin:0}' +
    '.radfeld{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:16px 36px;align-items:center;margin-bottom:12px}' +
    '.rad{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;border-radius:8px}.rad.zieht{cursor:grabbing}.rad svg{display:block;width:100%;height:auto;overflow:visible}.rad:focus-visible{outline:3px solid var(--akzent);outline-offset:4px}' +
    '.rad text{fill:currentColor;text-anchor:middle;font-weight:700;font-size:21px}.flaeche{fill:currentColor;fill-opacity:.07;stroke:currentColor;stroke-opacity:.45;stroke-width:1.5}.ht .flaeche{fill:var(--qlef-stufe-flaeche,var(--marke));fill-opacity:.45}.ues .flaeche{fill:var(--hts);fill-opacity:.25}' +
    '.vorn .flaeche{stroke:var(--klang);stroke-width:5;stroke-opacity:1}.mark{fill:none;stroke:currentColor;stroke-width:3;stroke-linejoin:round}' +
    '.rad circle{fill:var(--papier);stroke:currentColor;stroke-width:2}.rad .rand text{font-size:16px}.rand.start circle{fill:var(--aktiv);stroke:none}.rand.start text{fill:var(--aktiv-schrift)}' +
    '.zeiger{fill:var(--klang)}.rad .n1{font-family:var(--titelschrift);font-size:42px;font-weight:800}.rad .n2{font-size:22px}' +
    '.titel{font-family:var(--titelschrift);font-size:32px;font-weight:800;line-height:1.2}.satz{font-size:19px;font-weight:700;margin:4px 0}.satz .ht{color:var(--stufe)}.satz .ues{color:var(--hts)}' +
    'fieldset{border:0;padding:0;margin:14px 0 0}legend{padding:0;font-weight:700}label{display:flex;gap:9px;align-items:center;padding:4px 0;cursor:pointer}input{accent-color:var(--klang);width:18px;height:18px;margin:0}' +
    '.unter{display:block}.unter text{fill:currentColor;text-anchor:middle;font-weight:700;font-size:15px}.unter .kurz{font-size:13px;font-weight:400}.schritt path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}' +
    '.unter .ht text{fill:var(--stufe)}.unter .ht path{stroke:var(--stufe);stroke-width:3}.unter .ues text{fill:var(--hts)}.unter .ues path{stroke:var(--hts);stroke-width:3}.unter .an text{fill:var(--akzent)}.unter .an path{stroke:var(--akzent);stroke-width:4}' +
    '.laeuft .vf-stavenote,.laeuft .vf-ledgers,.laeuft .fest,.noten:not(.laeuft) .band{visibility:hidden}' +
    '@media(max-width:760px){.radfeld{grid-template-columns:minmax(0,1fr)}.rad{max-width:380px;width:100%;margin:0 auto}}';
  // As, Es, Des, Fis; B♭ und H bleiben
  function deutsch(n) {
    var l = n[0],
      z = n.slice(1);
    return !z || l === 'B'
      ? n
      : l + (z[0] === '♯' ? 'is'.repeat(z.length) : ('AE'.indexOf(l) < 0 ? 'es' : 's') + 'es'.repeat(z.length - 1));
  }
  // Schrittzeichen und Merksatz unter einer Notenzeile: xs Notenköpfe, stufen in Halbtönen
  function klammern(s, xs, y, stufen, worte, laenge) {
    var eng = Math.min.apply(
        null,
        worte.map((w, i) => (xs[i + 1] - xs[i]) / ((laenge || w.length) * 0.6)),
      ),
      gross = Math.max(8, Math.min(15, eng)); // kleiner, wenn die Wörter sonst zusammenstoßen
    return stufen.map((v, i) => {
      var a = xs[i] + 5,
        c = xs[i + 1] - 5,
        g = el(s, 'g', { 'class': 'schritt ' + QLEF.SCHRITTE[v].klasse });
      el(g, 'path', {
        d:
          v === 1
            ? 'M' + a + ' ' + y + 'L' + (a + c) / 2 + ' ' + (y + 15) + 'L' + c + ' ' + y
            : v === 3
              ? 'M' + a + ' ' + y + 'C' + a + ' ' + (y + 20) + ' ' + c + ' ' + (y + 20) + ' ' + c + ' ' + y
              : 'M' + a + ' ' + y + 'v13H' + c + 'v-13',
      });
      el(g, 'text', { x: (a + c) / 2, y: y + 34, style: 'font-size:' + gross + 'px' }, worte[i]);
      el(g, 'text', { x: (a + c) / 2, y: y + 51, 'class': 'kurz' }, QLEF.SCHRITTE[v].kurz);
      return g;
    });
  }

  // Notenkopf und Vorzeichen als Zeichen für das laufende Band, einmal pro Seite von OSMD gezeichnet: {kopf, '-2' … '2'}, Mitte des Notenkopfs bei 0/0
  var zeichen;
  function holeZeichen() {
    return (zeichen =
      zeichen ||
      QLEF.skript('lib/opensheetmusicdisplay.min.js')
        .then(() => {
          var d = document.body.appendChild(document.createElement('div'));
          d.style.cssText = 'position:absolute;left:-9999px;top:0;width:800px;visibility:hidden';
          var o = new opensheetmusicdisplay.OpenSheetMusicDisplay(d, {
            autoResize: false,
            backend: 'svg',
            drawTitle: false,
            drawPartNames: false,
            defaultColorMusic: 'currentColor',
          });
          return o
            .load(xml([-2, -1, 0, 1, 2].map((v, i) => ton(31 + i, v))))
            .then(() => {
              o.render();
              var z = {};
              // Fünf verschiedene Stammtöne, sonst stünde vor dem dritten ein Auflösungszeichen
              d.querySelectorAll('.vf-stavenote').forEach((n, i) => {
                var k = n.querySelector('.vf-notehead'),
                  b = k.getBBox(),
                  g = QLEF.neuSvg('g');
                g.setAttribute('transform', 'translate(' + -(b.x + b.width / 2) + ' ' + -(b.y + b.height / 2) + ')');
                var kopf = g.cloneNode();
                kopf.appendChild(k.cloneNode());
                z.kopf = kopf;
                n.querySelectorAll('.vf-modifiers path').forEach(q => g.appendChild(q.cloneNode()));
                z[i - 2] = g;
              });
              return z;
            })
            .finally(() => d.remove());
        })
        .catch(e => {
          console.error('Noten:', e);
          return null;
        }));
  }
  var NOTEN_HOEHE = 100,
    STILL = 1e-4; // Platz für den tiefsten Startton A3; Abweichung vom ganzen Schritt, die noch als Stillstand gilt

  customElements.define(
    'qlef-modi',
    class extends QLEF.Erkunden {
      // Die Tonleiter des Rads gehört immer auf die Klaviatur, sie braucht kein tonvorrat
      get zeigtTonvorrat() {
        return true;
      }
      hole() {
        return holeZeichen().then(z => {
          this.zeichen = z;
          return super.hole();
        });
      }
      aufbau() {
        var A = (this.q = Object.assign({}, SKALEN[this.getAttribute('skala')] || SKALEN.kirche)),
          g = this.tonAus('grundton', A.G, '4'),
          w = (this.getAttribute('merksatz') || '').trim().split(/\s+/);
        if (w.length === 7) A.W = w;
        // Die sieben Töne ab Grundton, ohne Oktave
        this.stamm = [g];
        for (var i = 0; i < 6; i++) {
          var t = this.stamm[i],
            nat = ton(t.s + 1, 0);
          this.stamm.push(ton(t.s + 1, t.m + A.S[i] - nat.m));
        }
        var box = document.createElement('div');
        box.innerHTML =
          '<style>' +
          STIL_MODI +
          '</style><div class="radfeld"><div class="rad" tabindex="0" role="slider" aria-label="Merksatz-Rad" aria-valuemin="1" aria-valuemax="7"></div>' +
          '<div class="info"><p class="titel"></p><p class="satz"></p><p class="text"></p><fieldset><legend>Vergleich</legend><label><input type="radio" name="art" value="toene">Gleiche Töne: der Startton wandert</label>' +
          '<label><input type="radio" name="art" value="startton">Gleicher Startton: immer ab ' +
          deutsch(g.n) +
          '</label></fieldset></div></div>';
        this.shadowRoot.insertBefore(box, this.kopf);
        var $ = (this.$ = q => box.querySelector(q));
        $('.text').after(this.leiste);
        this.gleich = this.getAttribute('vergleich') === 'startton';
        $('input[value=' + (this.gleich ? 'startton' : 'toene') + ']').checked = true;
        box.querySelectorAll('input').forEach(r =>
          r.addEventListener('change', () => {
            this.halte();
            this.gleich = r.value === 'startton';
            this.zeig(true);
            this.raste();
          }),
        );
        this.eine = this.playknopf('Tonleiter abspielen', () => {
          if (this.spieler.laeuft && !this.lauf) return this.halte();
          this.halte();
          this.eine.zeige(true);
          var start = (this.start = {});
          this.raste()
            .then(() => this.steht)
            .then(() => {
              if (this.start === start) {
                this.markiere();
                this.spiele(null, () => this.beschrifte());
              }
            });
        });
        this.alleSieben = this.knopf('Alle sieben durchlaufen', () => {
          if (this.lauf) return this.halte();
          this.halte();
          this.lauf = {};
          this.beschrifte();
          this.weiter(0, this.lauf);
        });
        this.knopf('Ein Wort zurück', () => {
          this.halte();
          this.zu((this.m + 6) % 7);
        });
        this.knopf('Ein Wort weiter', () => {
          this.halte();
          this.zu((this.m + 1) % 7);
        });
        var name = (this.getAttribute('modus') || '').toLowerCase();
        this.m = Math.max(
          0,
          A.M.findIndex(x => x.toLowerCase() === name),
        );
        this.baueRad();
        this.drehe(-this.m * WINKEL);
      }
      // Acht Töne des Modus m; tiefer Start bei A und H, damit alles in die Notenzeile passt
      leiter(m) {
        if (m === undefined) m = this.m;
        var a = this.stamm[this.gleich ? 0 : m],
          l = a.s % 7,
          t = [ton(7 * (l >= 5 ? 3 : 4) + l, a.v)];
        for (var i = 0; i < 7; i++) {
          var x = t[i],
            nat = ton(x.s + 1, 0);
          t.push(ton(x.s + 1, x.m + this.q.S[(m + i) % 7] - nat.m));
        }
        return t;
      }
      get titel() {
        return deutsch(this.stamm[this.gleich ? 0 : this.m].n) + '-' + this.q.M[this.m];
      }
      get zustand() {
        return this.m + ',' + this.gleich;
      }
      vorschlag() {
        return (
          this.titel +
          ': ' +
          this.leiter()
            .map(t => t.n)
            .join(' ') +
          '. ' +
          this.q.T[this.m].replace(/\.$/, '')
        );
      }
      // Beschriftung sofort, bis zum Stillstand läuft das Band. Fertige Noten erst, wenn das Rad kurz ruht. steht verspricht sie.
      zeig(melden) {
        this.beschrifteRad();
        return (this.steht = new Promise(ja => {
          this.offen = () => {
            this.offen = null;
            this.setzeNoten(this.leiter()).then(ok => {
              if (ok && melden) this.markiere();
              ja(ok);
            });
          };
          this.warteRuhe(melden ? 70 : 0);
        }));
      }
      warteRuhe(ms) {
        clearTimeout(this.gleichNoten);
        this.gleichNoten = setTimeout(() => {
          if (this.offen) this.offen();
        }, ms);
      }
      gezeichnet() {
        var svg = this.feld.querySelector('svg'),
          v = svg.viewBox.baseVal.width,
          z = svg.getBoundingClientRect().width / v || 1,
          sys = svg.querySelector('.vf-stave').getBBox();
        // Immer dieselben Plätze für die acht Noten, damit Band und fertige Noten genau aufeinander liegen
        var x0 = sys.x + 63,
          dx = (sys.x + sys.width - x0) / 7.6,
          B = (this.band = {
            x0: x0,
            dx: dx,
            rechts: sys.x + sys.width,
            unten: sys.y + sys.height,
            z: z,
            noten: {},
            klammern: {},
          });
        this.toene.forEach((x, i) => {
          var k = x.kopf.getBBox(),
            weg = 'translate(' + (x0 + i * dx - k.x - k.width / 2) + ' 0)',
            h = svg.getElementById(x.el.id + 'ledgers');
          x.el.setAttribute('transform', weg);
          if (h) h.setAttribute('transform', weg);
        });
        svg.parentNode.style.height = NOTEN_HOEHE * z + 'px';
        svg.style.overflow = 'visible';
        B.g = el(svg, 'g', { 'class': 'band' });
        B.hilfe = [0, 1, 2].map(() => el(B.g, 'g', {}));
        var u = this.unterzeile(92),
          t = this.toene,
          fest = el(u.svg, 'g', { 'class': 'fest' }),
          stufen = t.slice(1).map((x, i) => x.m - t[i].m);
        B.u = el(u.svg, 'g', { 'class': 'band' });
        B.xs = u.xs;
        B.passt = this.leiter().every((x, i) => t[i] && x.m === t[i].m && x.n === t[i].name);
        this.klammer = null;
        if (B.passt) {
          t.forEach((x, i) => el(fest, 'text', { x: u.xs[i], y: 16 }, x.name));
          this.klammer = klammern(
            fest,
            u.xs,
            28,
            stufen,
            stufen.map((x, i) => this.q.W[(this.m + i) % 7]),
          );
        }
        this.schiebe();
      }

      // ---------- Laufendes Band ----------
      // Spalte j zählt ohne Ende weiter, j=0 ist der erste Ton des ersten Modus. p ist die Spalte ganz links, beim Drehen auch dazwischen.
      // Gleiche Töne: Die Noten wandern mit. Gleicher Startton: Die Köpfe bleiben, nur Vorzeichen und Schritte wechseln.
      schiebe() {
        var B = this.band;
        if (!B) return;
        var p = -this.rot / WINKEL,
          still = Math.abs(p - Math.round(p)) < STILL;
        if (still || QLEF.ruhig()) p = Math.round(p);
        var laeuft =
          !!this.zeichen &&
          !(still && B.passt && this.leiter().every((x, i) => x.m === this.toene[i].m && x.n === this.toene[i].name));
        this.feld.classList.toggle('laeuft', laeuft);
        if (!laeuft) return;
        var a = Math.floor(p),
          f = p - a,
          mod = j => ((j % 7) + 7) % 7,
          L = this.leiter(mod(a)),
          N = this.leiter(mod(a + 1)),
          da = {},
          ka = {},
          hilfe = [];
        var sicht = (x, links, rechts) =>
          Math.max(0, x < 0 ? 1 + x / links : x > 7 * B.dx ? 1 - (x - 7 * B.dx) / rechts : 1);
        var setze = (o, x, y, s) => {
          o.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
          o.setAttribute('opacity', s);
        };
        var note = (id, t, x, s, deckt, name) => {
          // Feste Köpfe: Vorzeichen und Name blenden über, der Kopf bleibt voll sichtbar
          var n = B.noten[id];
          if (!n) {
            n = B.noten[id] = { g: el(B.g, 'g', {}), t: el(B.u, 'text', { y: 16 }, t.n) };
            n.g.appendChild(this.zeichen.kopf.cloneNode(true));
            n.v = n.g.appendChild(this.zeichen[t.v].cloneNode(true));
          }
          var y = B.unten - 5 * (t.s - 30);
          da[id] = 1;
          setze(n.g, x, y, s);
          n.v.setAttribute('opacity', deckt);
          n.t.setAttribute('x', x * B.z);
          n.t.setAttribute('opacity', name === undefined ? s * deckt : name);
          [B.unten + 10, B.unten + 20, B.unten - 50].forEach((h, i) => {
            if (s > 0 && (i < 2 ? y > h - 2.5 : y < h + 2.5)) hilfe.push([i, x, h, s]);
          });
        };
        if (this.gleich)
          L.forEach((t, k) => {
            var gleich = t.v === N[k].v;
            note(k + '/' + t.v, t, B.x0 + k * B.dx, 1, gleich ? 1 : Math.max(0, 1 - 2 * f));
            if (!gleich) note(k + '/' + N[k].v, N[k], B.x0 + k * B.dx, 1, Math.max(0, 2 * f - 1));
          });
        else {
          // Die Leiter steigt endlos, die Notenzeile nicht: Wo der Startton eine Oktave tiefer weitergeht, blendet in der Mitte dieses Schritts die tiefere Oktave über die höhere.
          // Kein Rutschen, sonst sähe es unterwegs nach anderen Tonhöhen aus.
          var sprung = N[0].s - L[1].s,
            q0 = Math.min(1, Math.max(0, 2 * f - 0.5)),
            blende = sprung ? q0 * q0 * (3 - 2 * q0) : 0;
          for (var j = a - 1; j <= a + 9; j++) {
            var x = (j - p) * B.dx,
              s = sicht(x, 24, Math.max(8, B.rechts - B.x0 - 7 * B.dx - 10));
            if (!s) continue;
            var k = j - a,
              t = k < 0 ? L[6] : k > 7 ? L[k - 7] : L[k],
              o = k < 0 ? -7 : k > 7 ? 7 : 0;
            if (blende < 1) note(j, { s: t.s + o, v: t.v, n: t.n }, B.x0 + x, s * (1 - blende), 1, s);
            if (blende > 0)
              note(j + '/tief', { s: t.s + o + sprung, v: t.v, n: t.n }, B.x0 + x, s * blende, 1, blende < 1 ? 0 : s);
          }
        }
        // Klammern und Merksatz laufen immer mit
        for (var i = a - 1; i <= a + 7; i++) {
          var kx = (i - p) * B.dx,
            q = B.klammern[i],
            ks = Math.max(0, kx < 0 ? 1 + kx / (0.6 * B.dx) : kx > 6 * B.dx ? 1 - (kx - 6 * B.dx) / (0.6 * B.dx) : 1);
          if (!ks) continue;
          // Schriftgröße nach dem längsten Wort, wie bei den fertigen Noten
          if (!q)
            q = B.klammern[i] = klammern(
              B.u,
              [0, B.dx * B.z],
              28,
              [this.q.S[mod(i)]],
              [this.q.W[mod(i)]],
              Math.max.apply(
                null,
                this.q.W.map(w => w.length),
              ),
            )[0];
          ka[i] = 1;
          setze(q, (B.x0 + kx) * B.z, 0, ks);
        }
        [
          [B.noten, da],
          [B.klammern, ka],
        ].forEach(l => {
          for (var id in l[0])
            if (!l[1][id]) {
              var n = l[0][id];
              if (n.t) {
                n.t.remove();
                n.g.remove();
              } else n.remove();
              delete l[0][id];
            }
        });
        B.hilfe.forEach((g, i) => {
          var h = hilfe.filter(q => q[0] === i);
          while (g.childNodes.length > h.length) g.lastChild.remove();
          h.forEach((q, n) => {
            var l = g.childNodes[n] || el(g, 'path', { fill: 'none', stroke: 'currentColor' });
            l.setAttribute('d', 'M' + (q[1] - 11.7) + ' ' + q[2] + 'h23.4');
            l.setAttribute('opacity', q[3]);
          });
        });
      }
      // Steht das Rad zwischen zwei Wörtern, dreht es zum näheren
      raste() {
        return Math.abs(this.rot / WINKEL - Math.round(this.rot / WINKEL)) < STILL
          ? Promise.resolve()
          : this.zu(this.m);
      }
      klingt(l) {
        super.klingt(l);
        var k = this.toene.indexOf(l[0]);
        if (k === 7) this.letzter = performance.now();
        (this.klammer || []).forEach((z, i) => z.classList.toggle('an', i === k - 1));
      }

      // ---------- Rad ----------
      baueRad() {
        var svg = (this.svg = el(this.$('.rad'), 'svg', { viewBox: '-232 -246 464 478', 'aria-hidden': 'true' })),
          d = (this.dreh = el(svg, 'g', {})),
          G = WINKEL;
        function pol(r, g) {
          var a = (g * Math.PI) / 180;
          return (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2);
        }
        this.q.W.forEach((wort, i) => {
          var h = this.q.S[i],
            g = el(d, 'g', {
              transform: 'rotate(' + i * G + ')',
              'class': 'feld ' + QLEF.SCHRITTE[h].klasse,
              'data-i': i,
            });
          el(g, 'path', {
            'class': 'flaeche',
            d:
              'M' +
              pol(84, -G / 2) +
              'L' +
              pol(200, -G / 2) +
              'A200 200 0 0 1 ' +
              pol(200, G / 2) +
              'L' +
              pol(84, G / 2) +
              'A84 84 0 0 0 ' +
              pol(84, -G / 2) +
              'Z',
          });
          el(g, 'path', {
            id: 'bogen' + i,
            fill: 'none',
            d: 'M' + pol(150, -G / 2) + 'A150 150 0 0 1 ' + pol(150, G / 2),
          });
          el(el(g, 'text', {}), 'textPath', { href: '#bogen' + i, startOffset: '50%' }, wort);
          el(g, 'path', { 'class': 'mark', d: FORM[h] });
        });
        this.rand = this.q.W.map((x, i) => {
          var g = el(d, 'g', { 'class': 'rand' });
          el(g, 'circle', { r: 18 });
          return { g: g, t: el(g, 'text', { y: 6 }), w: (i - 0.5) * G };
        });
        el(svg, 'path', { 'class': 'zeiger', d: 'M-15 -244H15L0 -212Z' });
        el(svg, 'circle', { r: 82 });
        this.n1 = el(svg, 'text', { y: -4, 'class': 'n1' });
        this.n2 = el(svg, 'text', { y: 26, 'class': 'n2' });
        var rad = this.$('.rad'),
          zug = null,
          winkel = e => {
            var r = svg.getBoundingClientRect();
            return (
              (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + (r.height * 246) / 478))) * 180) /
              Math.PI
            );
          };
        // Drehen mit Maus oder Finger, mit Schwung
        rad.addEventListener('pointerdown', e => {
          if (e.button) return;
          this.halte();
          var f = e.target.closest('.feld');
          rad.setPointerCapture(e.pointerId);
          zug = { w: winkel(e), t: e.timeStamp, v: 0, weg: 0, feld: f };
          rad.classList.add('zieht');
        });
        rad.addEventListener('pointermove', e => {
          if (!zug) return;
          var a = winkel(e),
            x = ((((a - zug.w) % 360) + 540) % 360) - 180,
            dt = Math.max(1, e.timeStamp - zug.t);
          zug.v = 0.6 * zug.v + (0.4 * x) / dt;
          zug.w = a;
          zug.t = e.timeStamp;
          zug.weg += Math.abs(x);
          this.drehe(this.rot + x);
        });
        var los = e => {
          if (!zug) return;
          var z = zug;
          zug = null;
          rad.classList.remove('zieht');
          if (z.weg < 4 && e.type === 'pointerup' && z.feld) return this.zu(+z.feld.dataset.i);
          var v = e.timeStamp - z.t > 80 ? 0 : Math.max(-2, Math.min(2, z.v)),
            ziel = Math.round((this.rot + v * 420) / G) * G;
          this.fahre(ziel, Math.max(260, Math.min(2200, Math.abs(ziel - this.rot) * 4)));
        };
        rad.addEventListener('pointerup', los);
        rad.addEventListener('pointercancel', los);
        rad.addEventListener('keydown', e => {
          var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          this.halte();
          this.zu((this.m + d + 7) % 7);
        });
      }
      beschrifteRad() {
        var q = this.q,
          m = this.m,
          t = this.leiter(),
          $ = this.$;
        this.n1.textContent = deutsch(t[0].n);
        this.n2.textContent = (q.K || q.M)[m];
        $('.titel').textContent = this.titel;
        $('.text').textContent = q.T[m];
        var o = $('.satz');
        o.textContent = '';
        for (var i = 0; i < 7; i++) {
          var j = (m + i) % 7,
            x = document.createElement('span');
          x.className = QLEF.SCHRITTE[q.S[j]].klasse;
          x.textContent = q.W[j];
          o.append(x, ' ');
        }
        this.rand.forEach((r, i) => {
          var k = (i - m + 7) % 7;
          r.t.textContent = t[k].n;
          r.g.classList.toggle('start', !k);
        });
        this.dreh.querySelectorAll('.feld').forEach((f, i) => f.classList.toggle('vorn', i === m));
        $('.rad').setAttribute('aria-valuenow', m + 1);
        $('.rad').setAttribute('aria-valuetext', q.W[m] + ': ' + this.titel);
      }
      drehe(r) {
        this.rot = r;
        this.dreh.setAttribute('transform', 'rotate(' + r + ')');
        this.rand.forEach(q => {
          var a = (q.w * Math.PI) / 180;
          q.g.setAttribute(
            'transform',
            'translate(' + 200 * Math.sin(a) + ' ' + -200 * Math.cos(a) + ') rotate(' + -r + ')',
          );
        });
        var i = ((Math.round(-r / WINKEL) % 7) + 7) % 7;
        if (i !== this.m) {
          this.m = i;
          this.zeig(true);
        } else if (this.offen) this.warteRuhe(70);
        this.schiebe();
      }
      // Hält die laufende Drehung an, fahre() setzt sie ein
      halteRad() {}
      fahre(ziel, ms) {
        var a = this.rot;
        this.halteRad();
        return new Promise(ja => {
          // Ohne sanften Start: Beim Loslassen dreht sich das Rad schon
          this.halteRad = QLEF.bewege(
            QLEF.ruhig() ? 1 : ms,
            p => this.drehe(a + (ziel - a) * p),
            ja,
            x => 1 - Math.pow(1 - x, 3),
          );
        });
      }
      zu(i) {
        var d = ((((-i * WINKEL - this.rot) % 360) + 540) % 360) - 180;
        return this.fahre(Math.round((this.rot + d) / WINKEL) * WINKEL, Math.max(260, Math.abs(d) * 5));
      }

      // ---------- Abspielen ----------
      halte() {
        this.lauf = this.start = null;
        clearTimeout(this.pause);
        this.halteRad();
        this.stoppe();
        this.beschrifte();
      }
      beschrifte() {
        this.eine.zeige(this.spieler.laeuft && !this.lauf);
        this.alleSieben.textContent = this.lauf ? 'Stopp' : 'Alle sieben durchlaufen';
      }
      // Alle Modi nacheinander; lauf unterscheidet diesen Durchgang von einem späteren
      async weiter(i, lauf) {
        await this.zu(i);
        await this.steht;
        if (this.lauf !== lauf) return;
        this.pause = setTimeout(() => {
          this.letzter = 0;
          this.markiere();
          this.spiele(null, () => {
            if (this.lauf !== lauf) return;
            // Bis zum Schluss geklungen? Sonst wurde angehalten, hier oder durch ein anderes Beispiel.
            var ganz = this.letzter && performance.now() - this.letzter > (0.8 * 240000) / this.tempo;
            if (ganz && i < 6) this.weiter(i + 1, lauf);
            else {
              this.lauf = null;
              this.beschrifte();
            }
          });
        }, 350);
      }
      disconnectedCallback() {
        if (this.eine) this.halte();
      }
    },
  );
})();
