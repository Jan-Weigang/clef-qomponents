// Aufgabentyp „Schrittweise erklären“: Ein Beispiel baut sich Schritt für Schritt auf.
//   <qlef-schritte>
//     <script type="application/xml"> … MusicXML … </script>
//     <ol>
//       <li data-dazu="ton:1">Text zum Schritt</li>
//       <li data-dazu="terz:1 quinte:1 name:1">…</li>
//     </ol>
//   </qlef-schritte>
// Ohne <ol> und bei hochgeladenen Stücken schlägt die Engine die Schritte selbst vor.
//
// Eine Spalte ist ein Einsatz: alle Noten, die gleichzeitig beginnen, über alle Notenzeilen. Gezählt wird ab 1, Pausen zählen nicht.
// data-dazu und data-weg nennen Teile als „teil:spalten“, z. B. „ton:2-8 name:1,3“. Ohne Spalten gilt der Teil für alle.
//   ton, terz, quinte, septime (Töne der Spalte von unten nach oben), alle (die ganze Spalte),
//   tonname, stufe, name (Akkordname), zahl (Nummer der Spalte, bis die Stufe an ihre Stelle tritt), schritt (Zeichen zwischen dieser und der vorigen Spalte)
// data-hoch, data-tief: Töne wandern eine Oktave, z. B. data-hoch="ton:1", um eine Umkehrung in Terzen umzuschichten
// data-wandern="2": Die zwei tiefsten Töne einer Tonleiter wandern nacheinander nach oben, -2 wandert zurück. Tonleiter = Grundton bis Oktave, Spalten in leiter
// data-farbe="1-3": Diese Töne bekommen Farben, und mit ihnen alle gleichen Töne im Beispiel
// data-spiel="1-7": Diese Spalten klingen, sonst die neuen. data-spiel="" lässt den Schritt stumm
// data-tempo="80": im notierten Rhythmus, Viertel = 80 (leer: Tempo des Stücks). Sonst sind alle Spalten gleich lang
// Attribute zusätzlich zu <qlef-notenblatt>: namen="Em F♯° *" und stufen="i ii° *" ersetzen die Vorschläge (ein Eintrag pro Spalte, * = nichts),
//   merksatz="Gustav Gans …" (ein Wort unter jedem Schrittzeichen der Tonleiter, wandert mit; ohne Wert wählt die Engine den passenden),
//   farben="4 3 0 1" (eigene Farbnummer pro Spalte für data-farbe, gleicher Ton = gleiche Nummer, Farbverlauf wie bei <qlef-notenblatt notenfarben>),
//   tonart="E-Moll" (Bezug der Stufen), leiter="1-8" (Spalten der Tonleiter), vorlage (zeigt die Schritte als HTML zum Kopieren und Ändern)
(function () {
  var TOENE = ['ton', 'terz', 'quinte', 'septime'],
    WEG = 1100,
    A = QLEF.analyse,
    // Beschriftung unter den Noten von oben nach unten: Höhe der Reihe und Schriftgröße
    REIHEN = { schritt: [24, 13], tonname: [22, 16], stufe: [31, 25], name: [21, 16] },
    STIL =
      '.schritte{display:grid;list-style:none;margin:10px 0 0;padding:0;font-size:1.12em}.schritte li{grid-area:1/1;max-width:62ch;visibility:hidden}.schritte li.jetzt{visibility:visible}' +
      '.gang{align-items:center}.gang button{min-height:44px;min-width:6.2em}.gang button:disabled{opacity:.4;cursor:default}.herkunft{margin:10px 0 0;font-size:.85em}' +
      '.noten .osmd-chord-symbol{display:none}.noten .verdeckt{opacity:0}.noten .neu{fill:var(--neu)}.noten .farbig{fill:hsl(var(--farbton) 80% var(--tonhell))}' +
      '.noten .schild{fill:currentColor;stroke:none;text-anchor:middle;font-family:var(--qlef-schrift,system-ui,sans-serif)}.noten .schild.neu{fill:var(--neu)}' +
      '.noten .schild.farbig{fill:hsl(var(--farbton) 80% var(--tonhell))}' +
      '.noten .linie{stroke:currentColor;fill:none}.noten .linie.neu{stroke:var(--neu);fill:none}' +
      'textarea{display:block;box-sizing:border-box;width:100%;height:220px;margin-top:8px;font:14px/1.4 ui-monospace,monospace}' +
      '@media(prefers-reduced-motion:no-preference){.weich :is(.teil,.osmd-staffline){transition:opacity .35s,transform 1.1s ease-in-out,translate 1.1s cubic-bezier(.2,.8,.4,1)}.weich .danach{animation:da .3s .9s backwards}@keyframes da{from{opacity:0}}}' +
      '@media print{.schritte{display:block;list-style:decimal;padding-left:28px}.schritte li{visibility:visible}.gang{display:none}.noten .verdeckt:not(.ersetzt){opacity:1}}';

  function spalten(t) {
    var l = [];
    (t || '')
      .split(',')
      .filter(Boolean)
      .forEach(function (s) {
        var q = s.split('-').map(Number);
        for (var i = q[0]; i <= (q[1] || q[0]); i++) l.push(i);
      });
    return l;
  }
  function zahlen(t) {
    return (t || '')
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
  }
  var neu = QLEF.neuSvg;

  // ---------- Akkorde bestimmen ----------
  // Halbtöne zwischen den Tönen in Terzen: [Zusatz zum Namen, Bezeichnung]
  var AKKORDE = {
      '4,3': ['', 'Dur'],
      '3,4': ['m', 'Moll'],
      '3,3': ['°', 'vermindert'],
      '4,4': ['+', 'übermäßig'],
      '4,3,3': ['7', 'ein Dominantseptakkord'],
      '4,3,4': ['maj7', 'Dur mit großer Septime'],
      '3,4,3': ['m7', 'Moll mit kleiner Septime'],
      '3,4,4': ['m(maj7)', 'Moll mit großer Septime'],
      '3,3,4': ['m7♭5', 'ein halbverminderter Septakkord'],
      '3,3,3': ['°7', 'ein verminderter Septakkord'],
    },
    // Akkordsymbole aus der Datei, Nummern wie in OSMD (ChordSymbolEnum)
    SYMBOLE = {
      0: '',
      1: 'm',
      2: '+',
      3: '°',
      4: '7',
      5: 'maj7',
      6: 'm7',
      7: '°7',
      9: 'm7♭5',
      10: 'm(maj7)',
      11: '6',
      12: 'm6',
      22: 'sus2',
      23: 'sus4',
      29: '5',
    };
  function buchstabe(n) {
    return 'CDEFGAH'.indexOf(n[0] === 'B' ? 'H' : n[0]);
  }
  // Lassen sich die Töne in Terzen schichten? Sonst null
  function akkord(namen) {
    var N = namen.filter(function (n, i) {
        return namen.indexOf(n) === i;
      }),
      fund = null;
    N.forEach(function (g) {
      var S = N.slice().sort(function (a, b) {
        function f(n) {
          return (buchstabe(n) - buchstabe(g) + 7) % 7;
        }
        return f(a) - f(b);
      });
      if (
        !S.every(function (n, i) {
          return (buchstabe(n) - buchstabe(g) + 7) % 7 === 2 * i;
        })
      )
        return;
      var H = S.slice(1).map(function (n, i) {
          return (A.hoehe(n) - A.hoehe(S[i]) + 12) % 12;
        }),
        a = AKKORDE[H.join()];
      if (a) fund = { grund: g, zusatz: a[0], art: a[1], toene: S, schritte: H };
    });
    return fund;
  }
  // Stufe bezogen auf die Durtonleiter über demselben Grundton: In Moll heißt es also i, ♭III, ♭VI
  function stufe(a, grundton) {
    var i = (buchstabe(a.grund) - buchstabe(grundton) + 7) % 7,
      v = ((((A.hoehe(a.grund) - A.hoehe(grundton) - [0, 2, 4, 5, 7, 9, 11][i]) % 12) + 18) % 12) - 6,
      z = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i],
      klein = /^(m(?!aj)|°)/.test(a.zusatz);
    return (v < 0 ? '♭' : '♯').repeat(Math.abs(v)) + (klein ? z.toLowerCase() : z) + a.zusatz.replace(/^m(?!aj)/, '');
  }
  function reihe(l) {
    return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
  }

  QLEF.typ(
    'qlef-schritte',
    'Schrittweise erklären',
    class extends QLEF.Aufgabe {
      aufbau() {
        var w = this.shadowRoot,
          k = (t, f) => this.gang.appendChild(this.knopf(t, f));
        w.appendChild(document.createElement('style')).textContent = STIL;
        this.gang = document.createElement('div');
        this.gang.className = 'leiste gang';
        this.gang.hidden = true;
        this.zurueck = k('Zurück', () => this.gehe(this.stand - 1));
        this.weiter = k('Weiter', () => {
          if (this.stand === this.plan.length - 1) this.gehe(0);
          else this.gehe(this.stand + 1, true);
        });
        this.nochmal = k('Noch einmal anhören', () => {
          this.stoppe();
          this.fuehreVor(true);
        });
        this.zaehler = this.gang.appendChild(document.createElement('span'));
        this.texte = document.createElement('ol');
        this.texte.className = 'schritte';
        this.texte.setAttribute('aria-live', 'polite');
        this.herkunft = document.createElement('p');
        this.herkunft.className = 'herkunft';
        this.feld.after(this.gang, this.texte, this.herkunft);
        if (this.hasAttribute('vorlage')) {
          this.html = document.createElement('details');
          this.html.hidden = true;
          this.html.innerHTML =
            '<summary>Schritte als HTML</summary><textarea readonly aria-label="Schritte als HTML"></textarea>';
          w.appendChild(this.html);
        }
      }

      // ---------- Zeichnen ----------
      gezeichnet() {
        if (this.osmd !== this.bekannt) {
          this.bekannt = this.osmd;
          this.feld.classList.remove('weich');
          this.plane();
        }
        this.zerlege();
        if (this.plan.length) this.gehe(this.stand);
        // Erst danach weich überblenden, sonst blitzt beim Öffnen kurz alles auf
        this.feld.getBoundingClientRect();
        requestAnimationFrame(() => this.feld.classList.add('weich'));
      }
      // Einmal pro Stück: Schritte bestimmen, Texte anlegen, Platz für Beschriftung und wandernde Töne schaffen
      plane() {
        this.ordne();
        this.deute();
        this.antwort = null;
        this.antwort = this.vorschlag();
        var ol = this.hochgeladen ? null : this.querySelector('ol'),
          L = ol && ol.querySelectorAll(':scope>li'),
          art = this.hochgeladen ? 'moeglich' : L && L.length ? '' : 'vorschlag';
        this.plan = (
          art ? this.schrittvorschlag() : [].map.call(L, l => Object.assign({ text: l.innerHTML }, l.dataset))
        ).map(p => this.pruefe(p));
        this.stand = 0;
        this.texte.textContent = '';
        this.plan.forEach(p => {
          this.texte.appendChild(document.createElement('li')).innerHTML = p.text;
        });
        this.gang.hidden = !this.plan.length;
        this.herkunft.textContent =
          art === 'moeglich'
            ? 'Mögliche typische Lösung, automatisch bestimmt. Andere Wege und Deutungen sind möglich.'
            : art
              ? 'Automatischer Vorschlag der Engine.'
              : '';
        this.herkunft.hidden = !art;
        if (this.html) {
          this.html.hidden = !this.plan.length;
          this.html.querySelector('textarea').value = this.alsHtml();
        }
        var da = {},
          wandert = false;
        this.plan.forEach(p => {
          p.neu.forEach(t => {
            da[t.split(':')[0]] = 1;
          });
          if (p.hoch.length || p.wandern) wandert = true;
        });
        if (da.zahl) da.stufe = 1;
        this.reihen = Object.keys(REIHEN).filter(r => da[r]);
        this.worte = da.schritt ? this.merkworte() : [];
        var R = this.osmd.EngravingRules,
          unten = this.reihen.reduce((s, r) => s + this.reihenhoehe(r), 0) / 10,
          oben = wandert ? 3 : 0;
        R.RenderChordSymbols = false;
        R.RenderMeasureNumbers = false;
        R.PageBottomMargin = 1 + unten;
        R.PageTopMargin = 1 + oben;
        R.MinSkyBottomDistBetweenSystems += unten + oben;
        R.MinimumDistanceBetweenSystems += unten + oben;
        // Drei Tonnamen nebeneinander brauchen mehr Platz als ein Akkord
        if (da.tonname && this.spalten.some(s => s.length > 2)) R.VoiceSpacingAddendVexflow += 1.5;
        // Wörter brauchen Platz: Die Zeile nutzt dann die ganze Breite
        if (this.worte.length) R.StretchLastSystemLine = true;
        this.osmd.render();
        this.lies();
      }
      // Gleichzeitig einsetzende Töne zu Spalten ordnen, jeweils von unten nach oben
      ordne() {
        var S = (this.spalten = []),
          t = -1;
        this.toene.forEach(x => {
          if (x.pause || x.vorschlagsnote) return;
          if (!S.length || x.t - t > 1e-6) {
            S.push([]);
            t = x.t;
          }
          S[S.length - 1].push(x);
        });
        S.forEach((s, i) => {
          s.sort((a, b) => (a.m || 0) - (b.m || 0));
          s.forEach((x, k) => {
            x.sp = i + 1;
            x.nr = k;
            x.m0 = x.m;
            x.t0 = x.t;
          });
        });
      }
      // Akkorde und Stufen: Angaben der Lehrkraft, dann Akkordsymbole der Datei, dann Vorschlag aus den Tönen
      deute() {
        var fest = n => (this.hochgeladen || !this.hasAttribute(n) ? null : this.getAttribute(n).trim().split(/\s+/)),
          symbole = {},
          P = x => A.name('CDEFGAH'[[0, 2, 4, 5, 7, 9, 11].indexOf(x.FundamentalNote)], x.AccidentalHalfTones);
        this.osmd.GraphicSheet.MeasureList.forEach(z =>
          z.forEach(
            m =>
              m &&
              m.staffEntries.forEach(e => {
                var s = e.sourceStaffEntry,
                  c = s && s.ChordContainers && s.ChordContainers[0];
                if (c && c.RootPitch && SYMBOLE[c.ChordKind] !== undefined)
                  symbole[s.AbsoluteTimestamp.RealValue.toFixed(5)] = {
                    grund: P(c.RootPitch),
                    zusatz: SYMBOLE[c.ChordKind],
                    bass: c.BassPitch ? '/' + P(c.BassPitch) : '',
                  };
              }),
          ),
        );
        var K = A.tonarten(this.toene, this.vorzeichen)[0],
          text = !this.hochgeladen && this.getAttribute('tonart'),
          // Auch ein Grundton allein genügt
          g = text && (A.leiter(text) || (A.ton(text) && { name: A.ton(text).name, toene: [A.ton(text).name] }));
        if (text && !g)
          this.melde('Die Tonart „' + text + '“ ist unbekannt. Möglich sind zum Beispiel „E-Moll“ und „D-Dorisch“.');
        this.tonart = g
          ? { name: g.name, grund: g.toene[0] }
          : K && { name: K.name, grund: K.leiter[0], leiter: K.leiter, fremd: K.fremd };
        this.akkorde = this.spalten.map(s => akkord(s.filter(x => x.name).map(x => x.name)));
        // Ein einzelner Akkord verrät keine Tonart: Er gilt dann selbst als Grundakkord
        var E = this.akkorde.filter(Boolean),
          e = E[0];
        if (!g && e && E.length === this.akkorde.length && E.every(a => a.toene.join() === e.toene.join()))
          this.tonart = { name: e.grund + (e.schritte[0] === 3 ? '-Moll' : '-Dur'), grund: e.grund };
        var N = fest('namen'),
          Z = fest('stufen'),
          wahl = (l, i, sonst) => (l ? (l[i] && l[i] !== '*' ? l[i] : '') : sonst);
        this.namen = [];
        this.stufen = [];
        this.symbole = [];
        this.spalten.forEach((s, i) => {
          var f = symbole[s[0].t.toFixed(5)],
            a = f || this.akkorde[i];
          this.symbole[i] = f ? f.grund + f.zusatz + f.bass : '';
          this.namen[i] = wahl(N, i, a ? a.grund + a.zusatz + (a.bass || '') : '');
          this.stufen[i] = wahl(Z, i, a && this.tonart ? stufe(a, this.tonart.grund) : '');
        });
        var l = spalten(this.hochgeladen ? '' : this.getAttribute('leiter'));
        this.leiter = l.length ? l.filter(i => this.spalten[i - 1]) : this.spalten.map((s, i) => i + 1);
      }
      // Ein Wort pro Schritt der Tonleiter: worte[j] gehört zum Schritt vor Spalte leiter[j]
      merkworte() {
        if (!this.hasAttribute('merksatz')) return [];
        var w = this.hochgeladen ? '' : this.getAttribute('merksatz').trim(),
          M = this.leiter.map(i => this.spalten[i - 1][0].m0);
        return [''].concat(w ? w.split(/\s+/) : QLEF.merksatz(M.slice(1).map((m, i) => m - M[i])));
      }
      reihenhoehe(r) {
        return REIHEN[r][0] + (r === 'schritt' && this.worte.length > 1 ? 17 : 0);
      }
      // „ton:2-8 name:1“ wird zu ['t0:2',…,'name:1'], nur was es im Stück gibt
      teile(t) {
        var l = [];
        (t || '')
          .split(/\s+/)
          .filter(Boolean)
          .forEach(s => {
            var q = s.split(':'),
              k = TOENE.indexOf(q[0]);
            if (k < 0 && q[0] !== 'alle' && !REIHEN[q[0]] && q[0] !== 'zahl')
              return console.warn('qlef-schritte: unbekannter Teil „' + q[0] + '“');
            (q[1] ? spalten(q[1]) : this.spalten.map((x, i) => i + 1)).forEach(i => {
              var S = this.spalten[i - 1];
              if (!S) return;
              if (q[0] === 'alle') S.forEach((x, j) => l.push('t' + j + ':' + i));
              else if (k >= 0) {
                if (S[k]) l.push('t' + k + ':' + i);
              } else l.push(q[0] + ':' + i);
            });
          });
        return l;
      }
      pruefe(p) {
        var n = this.teile(p.dazu),
          q = {
            text: p.text,
            neu: n,
            weg: this.teile(p.weg),
            hoch: this.teile(p.hoch),
            tief: this.teile(p.tief),
            farbe: spalten(p.farbe).filter(i => this.spalten[i - 1]),
            wandern: +p.wandern || 0,
            tempo: p.tempo,
            roh: p,
          };
        if (q.wandern && !this.istLeiter()) {
          console.warn('qlef-schritte: data-wandern braucht eine Tonleiter vom Grundton bis zur Oktave');
          q.wandern = 0;
        }
        var S = spalten(p.spiel).filter(i => this.spalten[i - 1]);
        if (p.spiel === undefined) {
          if (q.wandern) S = this.leiter;
          n.concat(q.hoch, q.tief).forEach(t => {
            var i = +t.split(':')[1];
            if (/^t\d/.test(t) && S.indexOf(i) < 0) S.push(i);
          });
          q.farbe.forEach(i => {
            if (S.indexOf(i) < 0) S.push(i);
          });
          S.sort((a, b) => a - b);
        }
        q.spiel = S;
        return q;
      }
      istLeiter() {
        var T = this.leiter.map(i => this.spalten[i - 1]);
        return (
          T.length > 2 &&
          T.every((s, i) => s.length === 1 && s[0].m && (!i || s[0].m > T[i - 1][0].m)) &&
          T[T.length - 1][0].m0 - T[0][0].m0 === 12
        );
      }

      // ---------- SVG in Teile zerlegen (nach jedem Zeichnen neu) ----------
      zerlege() {
        this.ordne();
        var svg = this.feld.querySelector('svg'),
          klaenge = new Map(),
          vf = new Map(),
          liste = l => [].slice.call(l);
        this.osmd.GraphicSheet.MeasureList.forEach(z =>
          z.forEach(
            m =>
              m &&
              m.staffEntries.forEach(e =>
                e.graphicalVoiceEntries.forEach(v =>
                  v.notes.forEach(g => {
                    if (g.vfnote) vf.set(g.getSVGGElement(), g.vfnote[0]);
                  }),
                ),
              ),
          ),
        );
        this.extra = neu('g', {}, svg);
        this.klaenge = klaenge;
        this.lied = [];
        this.oben = {};
        // Ein Klang ist ein SVG-Notenzeichen mit einem oder mehreren Köpfen
        this.spalten.forEach(s =>
          s.forEach(x => {
            var b = x.kopf.getBBox();
            x.x0 = b.x + b.width / 2;
            x.y0 = b.y + b.height / 2;
            x.b = b.width;
            x.teile = [x.kopf];
            var k = klaenge.get(x.el);
            if (!k) {
              var L = liste(x.el.closest('.vf-measure').querySelectorAll('.vf-stave path'))
                  .map(p => p.getBBox())
                  .filter(r => r.width > 5 && r.height < 1),
                id = x.el.id,
                st = svg.querySelector('[id="' + id + '-stem"]'),
                r = st && st.getBBox();
              k = {
                toene: [],
                stiel: st,
                fahne: x.el.querySelector('.vf-flag'),
                hilfs: liste(svg.querySelectorAll('[id="' + id + 'ledgers"] path')),
                oben: L[0].y,
                unten: L[4].y,
                ab: (L[4].y - L[0].y) / 4,
                extra: neu('g', {}, this.extra),
              };
              if (r) k.enden = [r.y, r.y + r.height];
              klaenge.set(x.el, k);
            }
            x.klang = k;
            k.toene.push(x);
          }),
        );
        klaenge.forEach((k, el) => {
          if (k.enden)
            k.auf =
              Math.min.apply(
                null,
                k.toene.map(x => x.y0),
              ) -
                k.enden[0] >
              k.enden[1] -
                Math.max.apply(
                  null,
                  k.toene.map(x => x.y0),
                );
          // Vorzeichen und Punkte gehören zu ihrem Kopf: VexFlow kennt die Nummer, sonst entscheidet die Höhe
          var P = liste(el.querySelectorAll('.vf-modifiers path')),
            M = ((vf.get(el) || {}).modifiers || []).filter(m => /accidentals|dots/.test(m.getCategory())),
            K = liste(el.querySelectorAll('.vf-notehead'));
          P.forEach((p, i) => {
            var x = P.length === M.length && k.toene.find(t => t.kopf === K[M[i].index]);
            if (!x) {
              var b = p.getBBox(),
                y = b.y + b.height / 2;
              x = k.toene.slice().sort((a, c) => Math.abs(a.y0 - y) - Math.abs(c.y0 - y))[0];
            }
            x.teile.push(p);
          });
        });
        // Balken, Bögen und Liedtext gehören zu den Spalten, die sie berühren
        var reihe = e => e.closest('.osmd-staffline'),
          alle = [].concat.apply([], this.spalten);
        svg.querySelectorAll('.vf-beam,.vf-stavetie,.vf-curve,.vf-tuplet').forEach(e => {
          var b = e.getBBox(),
            z = reihe(e);
          this.lied.push({
            el: e,
            ganz: true,
            toene: alle.filter(x => reihe(x.el) === z && x.x0 > b.x - 10 && x.x0 < b.x + b.width + 10),
          });
        });
        svg.querySelectorAll('.osmd-lyrics').forEach(e => {
          var b = e.getBBox(),
            z = reihe(e),
            m = b.x + b.width / 2,
            x = alle.filter(n => reihe(n.el) === z).sort((a, c) => Math.abs(a.x0 - m) - Math.abs(c.x0 - m))[0];
          if (x) this.lied.push({ el: e, toene: this.spalten[x.sp - 1] });
        });
        this.beschrifte(svg, reihe);
        var F = {};
        this.spalten.forEach(s =>
          s.forEach(x => {
            if (x.m && F[x.m % 12] === undefined) F[x.m % 12] = Object.keys(F).length;
          }),
        );
        // Farbton je Tonhöhe: eigene Nummern wie bei <qlef-notenblatt notenfarben>, sonst möglichst verschiedene Farben
        var E = this.hochgeladen ? [] : zahlen(this.getAttribute('farben')),
          gross = Math.max.apply(null, E.concat(1)),
          T = (this.farbton = {});
        for (var p in F) T[p] = (200 + F[p] * 137.5) % 360;
        this.spalten.forEach((s, i) => {
          if (E[i] >= 0)
            s.forEach(x => {
              if (x.m) T[x.m % 12] = (280 + (132 / gross) * E[i]) % 360;
            });
        });
        // Druckzeilen, damit eine Zeile ohne sichtbare Töne auch ohne Linien bleibt. Klammern vor mehreren Notenzeilen gehören zur Zeile auf ihrer Höhe.
        var Z = (this.zeilen = []);
        svg.querySelectorAll('.osmd-staffline').forEach(e => {
          var n = +/(\d+)-\d+$/.exec(e.id)[1],
            z = (Z[n] = Z[n] || { teile: [], spalten: [], o: 1e9, u: -1e9 }),
            b = e.getBBox();
          z.teile.push(e);
          z.o = Math.min(z.o, b.y);
          z.u = Math.max(z.u, b.y + b.height);
        });
        this.spalten.forEach(s => {
          var e = reihe(s[0].el),
            z = Z.find(z => z && z.teile.indexOf(e) >= 0);
          if (z) z.spalten.push(s);
        });
        liste(svg.children).forEach(e => {
          if (e === this.extra || e.matches('.osmd-staffline,defs,style')) return;
          var b = e.getBBox(),
            m = b.y + b.height / 2,
            z = b.height && Z.find(z => z && m >= z.o && m <= z.u);
          if (z) z.teile.push(e);
        });
      }
      // Reihen unter jeder Druckzeile. schild['tonname:3'] = SVG-Element
      beschrifte(svg, reihe) {
        var tiefe = {},
          ende = {},
          alt = this.spalten.map(s => this.zeile(s[0])),
          X = (this.X = this.spalten.map(s => s[0].x0)),
          schild = (this.schild = {}),
          ab = [];
        this.spalten.forEach((s, i) =>
          s.forEach(x => {
            var b = reihe(x.el).getBBox();
            ende[alt[i]] = Math.max(ende[alt[i]] || 0, b.x + b.width);
            tiefe[alt[i]] = Math.max(tiefe[alt[i]] || 0, b.y + b.height);
          }),
        );
        this.Y = alt.map(z => tiefe[z]);
        this.U = this.spalten.map(s => s[0].klang.unten); // Beschriftung und Notenzeile: Köpfe wandern nach U, Text nach Y
        this.spalten.forEach((s, i) => {
          if (i) ab.push(alt[i] === alt[i - 1] ? X[i] - X[i - 1] : ende[alt[i - 1]] - X[i - 1]);
        });
        // Mitte des Zeichens nach Spalte p. Am Zeilenumbruch steht es am Ende der oberen Zeile, hinter der letzten Note.
        this.mitte = p => ((alt[p + 1] === alt[p] ? X[p + 1] : ende[alt[p]]) + X[p]) / 2;
        var breit = Math.max(10, Math.min.apply(null, ab.concat(70)) / 2 - 5),
          start = this.leiter[0] || 1,
          woerter = [];
        this.spalten.forEach((s, i) => {
          var y = this.Y[i] + 4,
            oben = i ? this.Y[i - 1] - this.Y[i] : 0,
            n = ':' + (i + 1);
          var text = (art, t, r) => {
            if (t) {
              schild[art + n] = neu(
                'text',
                {
                  'class': 'schild teil ' + art,
                  x: X[i],
                  y: y + REIHEN[r][0] * 0.78,
                  'font-size': REIHEN[r][1],
                  'font-weight': r === 'name' ? 400 : 700,
                },
                this.extra,
              );
              schild[art + n].textContent = t;
            }
          };
          this.reihen.forEach(r => {
            if (r === 'schritt') {
              // Gleiche Zeichen wie in der Musiktheorie üblich: Winkel = Halbton, eckige Klammer = Ganzton, sonst die Zahl der Halbtöne
              var v = this.spalten[i - 1],
                h = v && Math.abs(s[0].m0 - v[0].m0);
              if (h) {
                var z = y + oben,
                  m = this.mitte(i - 1),
                  g = (schild['schritt' + n] = neu('g', { 'class': 'teil' }, this.extra));
                neu(
                  'path',
                  {
                    'class': 'linie',
                    d:
                      h === 1
                        ? 'M' +
                          (m - breit) +
                          ' ' +
                          (z + 4) +
                          'L' +
                          m +
                          ' ' +
                          (z + 17) +
                          'L' +
                          (m + breit) +
                          ' ' +
                          (z + 4)
                        : 'M' + (m - breit) + ' ' + (z + 4) + 'v12H' + (m + breit) + 'v-12',
                    'stroke-width': h === 1 ? 2.6 : 1.6,
                  },
                  g,
                );
                if (h > 2) neu('text', { 'class': 'schild', x: m, y: z + 12, 'font-size': 12 }, g).textContent = h;
                var w = this.worte[this.leiter.indexOf(i + 1)];
                if (w) {
                  neu(
                    'text',
                    { 'class': 'schild', x: m, y: z + 34, 'font-size': 14, 'font-weight': 700 },
                    g,
                  ).textContent = w;
                  woerter.push(g);
                }
                g.mitte = m;
              }
            } else if (r === 'stufe') {
              text('stufe', this.stufen[i], r);
              text('zahl', String(i + 2 - start), r);
            } else text(r, r === 'name' ? this.namen[i] : ' ', r);
            y += this.reihenhoehe(r);
          });
        });
        // Wörter kleiner, wenn sie sonst zusammenstoßen. Beim Wandern rücken sie im Kreis weiter, dann zählt jede Stellung.
        var klein = 1,
          runden = this.plan.some(p => p.wandern) ? woerter.length : 1,
          W = woerter.map(g => {
            var t = g.lastChild,
              b = t.getBBox();
            return { t: t, b: b.width, m: b.x + b.width / 2, y: b.y };
          });
        W.forEach((w, j) => {
          var v = W[j - 1];
          if (v && Math.abs(v.y - w.y) < 1 && w.m > v.m)
            for (var r = 0; r < runden; r++)
              klein = Math.min(klein, (w.m - v.m - 5) / ((W[(j + r) % W.length].b + W[(j - 1 + r) % W.length].b) / 2));
        });
        W.forEach(w => w.t.setAttribute('font-size', Math.max(8, 14 * klein)));
      }

      // ---------- Zustand ----------
      // Alles, was nach Schritt k zu sehen ist
      setze(k) {
        var da = (this.da = {}),
          h = (this.hoch = {}),
          f = (this.farben = {});
        this.rolle = 0;
        this.jetzt = this.plan[k];
        this.plan.slice(0, k + 1).forEach(p => {
          p.weg.forEach(t => {
            delete da[t];
          });
          p.neu.forEach(t => {
            da[t] = 1;
          });
          p.farbe.forEach(i =>
            this.spalten[i - 1].forEach(x => {
              f[x.m0 % 12] = 1;
            }),
          );
          p.hoch.forEach(t => {
            h[t] = (h[t] || 0) + 1;
          });
          p.tief.forEach(t => {
            h[t] = (h[t] || 0) - 1;
          });
          this.rolle = this.begrenze(this.rolle + p.wandern);
        });
      }
      begrenze(r) {
        return Math.max(0, Math.min(this.leiter.length - 2, r));
      }
      male() {
        if (!this.plan.length) return;
        var N = this.leiter.length - 1,
          r = this.rolle,
          frisch = {},
          da = this.da,
          ein = (e, an) => {
            e.classList.add('teil');
            e.classList.toggle('verdeckt', !an);
          };
        this.jetzt.neu.forEach(t => {
          frisch[t] = 1;
        });
        this.spalten.forEach((s, i) =>
          s.forEach(x => {
            var t = 't' + x.nr + ':' + x.sp;
            x.da = !!da[t];
            x.oktaven = this.hoch[t] || 0;
            x.dx = x.dy = x.dtext = 0;
            x.t = x.t0;
            x.neu = frisch[t];
          }),
        );
        // Tonleiter mit gewanderten Tönen: Jeder Ton rückt auf seinen neuen Platz
        if (this.plan.some(p => p.wandern)) {
          this.leiter.forEach((s, j) => {
            if (j === N) return;
            var x = this.spalten[s - 1][0],
              p = this.leiter[(j - r + N) % N] - 1;
            x.oktaven += j < r ? 1 : 0;
            x.dx = this.X[p] - x.x0;
            x.dy = this.U[p] - this.U[s - 1];
            x.dtext = this.Y[p] - this.Y[s - 1];
            x.t = this.spalten[p][0].t0;
          });
          this.oberton(r);
        }
        [].concat
          .apply([], this.spalten)
          .concat(Object.values(this.oben))
          .forEach(x => {
            x.m = x.m0 + 12 * x.oktaven;
            var f = this.farben[x.m0 % 12],
              hoch = x.oktaven * 3.5 * x.klang.ab;
            x.teile.forEach(e => {
              ein(e, x.da);
              e.style.transform = 'translateX(' + x.dx + 'px)';
              e.style.translate = '0 ' + (x.dy - hoch) + 'px';
              e.classList.toggle('neu', !!x.neu && !f);
              e.classList.toggle('farbig', !!f);
              if (f) e.style.setProperty('--farbton', this.farbton[x.m0 % 12]);
            });
          });
        this.klaenge.forEach(k => this.maleKlang(k, ein));
        this.zeilen.forEach((z, i) => {
          var an = !i || !z.spalten.length || z.spalten.some(s => s.some(x => x.da));
          z.teile.forEach(e => e.classList.toggle('verdeckt', !an));
        });
        this.lied.forEach(l =>
          ein(l.el, l.ganz ? l.toene.every(x => x.da && !x.oktaven && !x.dx) : l.toene.some(x => x.da)),
        );
        for (var n in this.schild) {
          var q = n.split(':'),
            i = +q[1],
            e = this.schild[n],
            s = this.spalten[i - 1],
            x = s[0],
            j = this.leiter.indexOf(i);
          if (q[0] === 'tonname') {
            var o = j === N && this.oben[r],
              l = (o ? [o] : s.filter(t => t.da)).filter(t => t.name).sort((a, b) => a.m - b.m),
              bunt = l.length === 1 && !!this.farben[l[0].m0 % 12];
            if (l.length) e.textContent = l.map(t => t.name).join(' ');
            e.classList.toggle('farbig', bunt);
            if (bunt) e.style.setProperty('--farbton', this.farbton[l[0].m0 % 12]);
            e.style.transform = 'translate(' + x.dx + 'px,' + x.dtext + 'px)';
          }
          if (q[0] === 'schritt' && r && j > 0) {
            var p = this.leiter[(j - 1 - r + N) % N];
            e.style.transform =
              'translate(' + (this.mitte(p - 1) - e.mitte) + 'px,' + (this.Y[p - 1] - this.Y[i - 2]) + 'px)';
          } else if (q[0] === 'schritt') e.style.transform = '';
          var weg = q[0] === 'zahl' && da['stufe:' + i];
          ein(e, da[n] && !weg);
          e.classList.toggle('ersetzt', q[0] === 'zahl');
          e.classList.toggle('neu', !!frisch[n]);
          e.querySelectorAll('.linie,.schild').forEach(c => c.classList.toggle('neu', !!frisch[n]));
        }
        this.markiere();
      }
      // Hals, Fähnchen und Hilfslinien passen nur zum vollständigen Klang an seinem Platz. Sonst eigene zeichnen.
      maleKlang(k, ein) {
        var V = k.toene.filter(x => x.da),
          bewegt = V.some(x => x.oktaven || x.dx || x.dy) || k.kopie,
          ganz = !bewegt && V.length === k.toene.length;
        if (k.stiel) ein(k.stiel, ganz);
        if (k.fahne) ein(k.fahne, ganz);
        k.hilfs.forEach(p => {
          var y = p.getBBox().y;
          ein(
            p,
            V.some(x => !x.oktaven && !x.dx && !x.dy && (y > k.unten ? x.y0 > y - 1 : x.y0 < y + 1)),
          );
        });
        var P = V.map(x => ({
            x: x.x0 + x.dx,
            y: x.y0 + x.dy - x.oktaven * 3.5 * k.ab,
            b: x.b,
            o: k.oben + x.dy,
            u: k.unten + x.dy,
            weg: x.oktaven || x.dx || x.dy,
          })),
          s = JSON.stringify([ganz, bewegt, P]);
        if (s === k.schluessel) return;
        k.schluessel = s;
        k.extra.textContent = '';
        if (ganz || !P.length) return;
        var linie = (d, w) =>
          neu('path', { 'class': 'linie' + (bewegt ? ' danach' : ''), d: d, 'stroke-width': w }, k.extra);
        P.forEach(p => {
          if (!p.weg) return;
          for (var y = p.u + k.ab; y < p.y + 1; y += k.ab)
            linie('M' + (p.x - p.b * 0.75) + ' ' + y + 'h' + p.b * 1.5, 1);
          for (y = p.o - k.ab; y > p.y - 1; y -= k.ab) linie('M' + (p.x - p.b * 0.75) + ' ' + y + 'h' + p.b * 1.5, 1);
        });
        if (!k.enden) return;
        var Y = P.map(p => p.y),
          hoch = Math.min.apply(null, Y),
          tief = Math.max.apply(null, Y),
          mitte = (P[0].o + P[0].u) / 2,
          auf = bewegt ? tief - mitte >= mitte - hoch : k.auf,
          x = auf ? P[0].x + P[0].b / 2 - 0.7 : P[0].x - P[0].b / 2 + 0.7;
        linie(
          'M' +
            x +
            ' ' +
            (auf ? tief : hoch) +
            'V' +
            (bewegt ? (auf ? hoch - 3.5 * k.ab : tief + 3.5 * k.ab) : k.enden[auf ? 0 : 1]),
          1.5,
        );
      }
      // Ist der unterste Ton gewandert, beginnt die Leiter mit dem nächsten. Dessen Oktave schließt sie oben ab.
      oberton(r) {
        var letzter = this.spalten[this.leiter[this.leiter.length - 1] - 1][0],
          da = letzter.da;
        letzter.da = da && !r;
        // Im Druck erscheint sonst alles, auch was gerade durch einen anderen Ton ersetzt ist
        letzter.teile.forEach(e => e.classList.toggle('ersetzt', !!r));
        if (r && !this.oben[r]) {
          var x = this.spalten[this.leiter[r] - 1][0],
            alt = x.klang,
            q = x.el.cloneNode(true),
            Q = [].slice.call(q.querySelectorAll('path')),
            O = [].slice.call(x.el.querySelectorAll('path'));
          q.removeAttribute('id');
          q.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
          var c = (this.oben[r] = Object.assign({}, x, {
            oktave: x.oktave + 1,
            el: q,
            kopf: Q[O.indexOf(x.kopf)],
            teile: x.teile.map(e => Q[O.indexOf(e)]),
            quelle: x,
          }));
          Q.forEach(e => {
            e.classList.remove('klingt', 'neu');
            if (c.teile.indexOf(e) < 0) e.remove();
          });
          c.klang = {
            toene: [c],
            hilfs: [],
            oben: alt.oben,
            unten: alt.unten,
            ab: alt.ab,
            enden: alt.enden,
            auf: alt.auf,
            kopie: true,
            extra: neu('g', {}, this.extra),
          };
          this.klaenge.set(q, c.klang);
          this.extra.appendChild(q);
          // Schon am Ziel erscheinen statt dorthin zu fliegen
          c.teile.forEach(e => {
            e.classList.add('teil', 'verdeckt');
            e.style.transition = 'none';
            e.style.transform = 'translateX(' + (letzter.x0 - x.x0) + 'px)';
            e.style.translate = '0 ' + -3.5 * alt.ab + 'px';
          });
          q.getBoundingClientRect();
          c.teile.forEach(e => {
            e.style.transition = '';
          });
        }
        for (var n in this.oben) {
          var o = this.oben[n];
          o.da = da && +n === r;
          o.teile.forEach(e => e.classList.toggle('ersetzt', +n !== r));
          o.oktaven = 1;
          o.dx = letzter.x0 - o.quelle.x0;
          o.dy = this.U[letzter.sp - 1] - this.U[o.quelle.sp - 1];
          o.t = letzter.t0;
          o.d = letzter.d;
          o.neu = false;
        }
        // Nur der passende Schlusston gehört zum Beispiel
        this.toene = this.toene
          .filter(x => !x.quelle)
          .concat(r ? [this.oben[r]] : [])
          .sort((a, b) => a.t - b.t);
      }

      // ---------- Schritte ----------
      gehe(k, vor) {
        this.stoppe();
        this.stand = k;
        var P = this.plan,
          p = P[k];
        [].forEach.call(this.texte.children, (l, i) => l.classList.toggle('jetzt', i === k));
        this.zurueck.disabled = !k;
        this.weiter.textContent = k && k === P.length - 1 ? 'Von vorn' : 'Weiter';
        this.weiter.disabled = P.length < 2;
        this.nochmal.disabled = !p.spiel.length;
        this.zaehler.textContent = 'Schritt ' + (k + 1) + ' von ' + P.length;
        if (vor) this.fuehreVor();
        else {
          this.setze(k);
          this.male();
        }
        QLEF.sende(this, 'qlef-schritt', { schritt: k + 1, von: P.length });
      }
      // Den Schritt aufbauen: erst wandern, dann erscheinen neue Töne, sobald ihre Spalte klingt
      fuehreVor(nochmal) {
        var k = this.stand,
          p = this.plan[k],
          S = p.spiel,
          klang = null,
          uhr = 0,
          ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches,
          neueToene = p.neu.filter(t => /^t\d/.test(t)),
          aufbauen = S.length > 1 && (neueToene.length || p.farbe.length) && !p.wandern;
        var halt = () => {
          if (this.halt !== halt) return;
          this.halt = null;
          clearTimeout(uhr);
          if (klang) klang();
          this.setze(k);
          this.male();
          this.klingt([]);
        };
        this.halt = halt;
        clearTimeout(this.uhr);
        this.klingt([]);
        var spiele = () => {
          if (!S.length) return halt();
          this.setze(k);
          if (aufbauen) {
            p.neu.forEach(t => {
              if (S.indexOf(+t.split(':')[1]) >= 0) delete this.da[t];
            });
            p.farbe.forEach(i =>
              this.spalten[i - 1].forEach(x => {
                delete this.farben[x.m0 % 12];
              }),
            );
            this.plan.slice(0, k).forEach(q =>
              q.farbe.forEach(i =>
                this.spalten[i - 1].forEach(x => {
                  this.farben[x.m0 % 12] = 1;
                }),
              ),
            );
          }
          var voll = Object.assign({}, this.da);
          p.neu.forEach(t => {
            voll[t] = 1;
          });
          this.male();
          var F,
            liste = [].concat
              .apply(
                [],
                S.map(i => this.spalten[i - 1]),
              )
              .concat(p.wandern || this.rolle ? Object.values(this.oben) : [])
              .filter(x =>
                x.quelle
                  ? x.da
                  : voll['t' + x.nr + ':' + x.sp] && !(this.rolle && x.sp === this.leiter[this.leiter.length - 1]),
              );
          liste.sort((a, b) => a.t - b.t);
          if (p.tempo !== undefined) {
            F = this.klangfolge(liste);
            var z = this.tempo / (+p.tempo || this.tempo);
            F.forEach(x => {
              x.t *= z;
              x.d *= z;
            });
          } else {
            var Z = [];
            liste.forEach(x => {
              if (Z.indexOf(x.t) < 0) Z.push(x.t);
            });
            var D = Z.length < liste.length || p.farbe.length ? 900 : 430;
            F = liste.map(x => ({ m: x.m, schlag: x.schlag, t: Z.indexOf(x.t) * D, d: D, noten: [x] }));
          }
          if (!F.length) return halt();
          // Wandernde Töne erst ankommen lassen
          if ((p.hoch.length || p.tief.length) && !nochmal && !ruhig)
            F.forEach(x => {
              x.t += WEG;
            });
          var h = QLEF.klang.folge(F, {
            ende: halt,
            zeig: l => {
              if (this.halt !== halt) return;
              var X = [].concat.apply(
                [],
                l.map(x => x.noten),
              );
              if (aufbauen && X.length) {
                X.forEach(x => {
                  p.neu.forEach(t => {
                    if (+t.split(':')[1] === x.sp) this.da[t] = 1;
                  });
                  if (p.farbe.indexOf(x.sp) >= 0) this.farben[x.m0 % 12] = 1;
                });
                this.male();
              }
              this.klingt(X);
            },
          });
          klang = h;
        };
        if (!p.wandern || nochmal || ruhig) return spiele();
        // Die Tonleiter rückt Ton für Ton weiter
        this.setze(k);
        var ziel = this.rolle,
          r = k ? (this.setze(k - 1), this.rolle) : 0;
        this.setze(k);
        var rueck = () => {
          if (r === ziel) return spiele();
          r += ziel > r ? 1 : -1;
          this.rolle = r;
          this.male();
          uhr = setTimeout(rueck, WEG + 350);
        };
        rueck();
      }

      // ---------- Antippen, Abspielen und Klaviatur kennen nur, was schon zu sehen ist ----------
      mit(liste, tu) {
        var a = this.toene;
        this.toene = liste;
        try {
          return tu();
        } finally {
          this.toene = a;
        }
      }
      sichtbar() {
        return this.toene.filter(x => x.da);
      }
      stelle(e) {
        return this.mit(this.sichtbar(), () => super.stelle(e));
      }
      imMoment(t) {
        return super.imMoment(t).filter(x => x.da);
      }
      klangfolge(l) {
        return super.klangfolge(l || this.sichtbar());
      }
      // Die Klaviatur zeigt die Töne des Schritts, ohne neue Töne alles Sichtbare. Das gehört zur Erklärung und braucht kein tonvorrat.
      get zeigtTonvorrat() {
        return !!this.plan || super.zeigtTonvorrat;
      }
      markiere() {
        if (!this.plan) return super.markiere();
        var S = this.jetzt ? this.jetzt.spiel : [],
          V = this.sichtbar(),
          l = V.filter(x => S.indexOf(x.sp) >= 0 || x.quelle);
        this.mit(
          (l.length ? l : V).slice().sort((a, b) => a.t - b.t || a.m - b.m),
          () => super.markiere(),
        );
      }

      // ---------- Vorschläge ----------
      istAkkordfolge() {
        return this.akkorde.filter(Boolean).length * 2 >= this.akkorde.length;
      }
      vorschlag() {
        if (this.antwort) return this.antwort;
        if (!this.akkorde || !this.istAkkordfolge()) return super.vorschlag();
        return (
          (this.tonart ? this.tonart.name + ': ' : '') +
          this.namen.map((n, i) => (n ? n + (this.stufen[i] ? ' (' + this.stufen[i] + ')' : '') : '?')).join(', ')
        );
      }
      schrittvorschlag() {
        return !this.spalten.length || !this.tonart
          ? [{ dazu: 'alle', text: 'Das ist das Beispiel.' }]
          : this.istAkkordfolge()
            ? this.akkordschritte()
            : this.melodieschritte();
      }
      // Akkorde einen nach dem anderen: Töne bestimmen, in Terzen umschichten, benennen. Am Schluss alle mit Stufen.
      akkordschritte() {
        var P = [],
          gesehen = {},
          zurueck = '';
        this.spalten.forEach((s, i) => {
          var a = this.akkorde[i],
            n = i + 1;
          if (!a || gesehen[a.toene.join()] || Object.keys(gesehen).length >= 6) return;
          gesehen[a.toene.join()] = 1;
          P.push({
            dazu: 'alle:' + n + ' tonname:' + n,
            tief: zurueck,
            spiel: String(n),
            text:
              (P.length ? 'Der nächste Akkord. ' : 'Bestimme zuerst die Töne. ') +
              'Von unten nach oben sind es ' +
              reihe(s.map(x => x.name)) +
              '.',
          });
          zurueck = '';
          // Umkehrung: Die unteren Töne wandern nach oben, bis der Grundton unten liegt
          var u = s.findIndex(x => x.name === a.grund),
            M = s
              .slice(u)
              .map(x => x.m)
              .concat(s.slice(0, u).map(x => x.m + 12));
          var terzen = s.length === a.toene.length && M.every((m, j) => !j || m - M[j - 1] === a.schritte[j - 1]);
          if (u && terzen) {
            zurueck = s
              .slice(0, u)
              .map((x, j) => TOENE[j] + ':' + n)
              .join(' ');
            var w = s.slice(0, u).map(x => x.name);
            P.push({
              hoch: zurueck,
              text:
                'Der Akkord steht in einer Umkehrung. Schichte um: ' +
                reihe(w) +
                (w.length > 1 ? ' wandern' : ' wandert') +
                ' eine Oktave nach oben. Jetzt liegen alle Töne in Terzen übereinander, und ' +
                a.grund +
                ' ist der Grundton.',
            });
          } else if (!terzen)
            P.push({
              spiel: String(n),
              text:
                'Ordne die Töne in Terzen und lass doppelte weg: ' +
                a.toene.join(' – ') +
                '. Der Grundton ist ' +
                a.grund +
                '.',
            });
          var eigen = a.grund + a.zusatz,
            name = this.namen[i],
            b = document.createElement('b');
          b.textContent = name;
          P.push({
            dazu: 'name:' + n,
            spiel: String(n),
            text:
              (u || !terzen ? '' : 'Die Töne liegen schon in Terzen übereinander, ' + a.grund + ' ist der Grundton. ') +
              'Die Abstände von unten nach oben sind ' +
              reihe(a.schritte) +
              ' Halbtöne. Das ist ' +
              (/^(verm|über)/.test(a.art) ? 'ein ' + a.art + 'er Dreiklang' : a.art) +
              '.' +
              (name === eigen
                ? ' Der Akkord heißt <b>' + eigen + '</b>.'
                : name
                  ? ' Danach heißt er ' + eigen + ', vorgegeben ist ' + b.outerHTML + '.'
                  : ''),
          });
        });
        if (!P.length) return this.melodieschritte();
        var t = document.createElement('b');
        t.textContent = this.tonart.name;
        P.push({
          dazu: 'alle tonname name stufe',
          tief: zurueck,
          spiel: '1-' + this.spalten.length,
          text:
            'Alle Akkorde im Zusammenhang. Als Tonart passt ' + t.outerHTML + '. Unter den Noten stehen die Stufen.',
        });
        return P;
      }
      // Melodie: anhören, neue Töne sammeln, Grundton und Tonart bestimmen
      melodieschritte() {
        var n = this.spalten.length,
          neue = [],
          da = {},
          letzte = this.spalten[n - 1][0].name,
          T = this.tonart,
          g = T.grund,
          P = [{ dazu: 'alle', tempo: '', text: 'Hör dir das Stück an. Welche Tonleiter steckt darin?' }];
        this.spalten.forEach((s, i) => {
          var l = s.filter(x => x.name && !da[x.name]);
          l.forEach(x => {
            da[x.name] = 1;
          });
          if (l.length) neue.push({ i: i + 1, n: l.map(x => x.name) });
        });
        if (!neue.length) return P;
        for (var i = 0; i < neue.length; i += 3) {
          var l = neue.slice(i, i + 3),
            k = l.map(x => x.i).join(),
            N = [].concat.apply(
              [],
              l.map(x => x.n),
            );
          P.push({
            dazu: 'tonname:' + k,
            farbe: k,
            text:
              (i ? 'Weiter geht es mit ' : 'Sammle jeden neuen Ton. Zuerst ' + (N.length > 1 ? 'kommen ' : 'kommt ')) +
              reihe(N) +
              '. Gleiche Töne bekommen überall dieselbe Farbe.',
          });
        }
        var V = Object.keys(da),
          ab = A.hoehe(g);
        V.sort((a, b) => ((A.hoehe(a) - ab + 12) % 12) - ((A.hoehe(b) - ab + 12) % 12));
        P.push({ spiel: '', text: 'Das ist der <b>Tonvorrat</b>: ' + V.join(' ') + '.' });
        P.push({
          spiel: String(n),
          text:
            'Suche den Grundton. Das Stück endet auf ' +
            letzte +
            '. ' +
            (letzte === g
              ? 'Das spricht für <b>' + g + '</b> als Grundton.'
              : 'Zum Tonvorrat passt trotzdem ' +
                g +
                ' am besten. Prüfe mit den Ohren, welcher Ton wie ein Schluss klingt.'),
        });
        var b = document.createElement('b');
        b.textContent = T.name;
        P.push({
          spiel: '',
          text:
            'Vom Grundton aus geordnet passt der Tonvorrat zu ' +
            b.outerHTML +
            (T.leiter ? ': ' + T.leiter.join(' ') + '.' : '.') +
            (T.fremd && T.fremd.length
              ? ' Nicht zur Leiter ' + (T.fremd.length > 1 ? 'gehören ' : 'gehört ') + reihe(T.fremd) + '.'
              : ''),
        });
        return P;
      }
      alsHtml() {
        var w = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
        return (
          '<ol>\n' +
          this.plan
            .map(
              p =>
                '  <li' +
                ['dazu', 'weg', 'hoch', 'tief', 'wandern', 'farbe', 'spiel', 'tempo']
                  .filter(k => p.roh[k] !== undefined && (p.roh[k] !== '' || k === 'spiel' || k === 'tempo'))
                  .map(k => ' data-' + k + '="' + w(p.roh[k]) + '"')
                  .join('') +
                '>' +
                p.text +
                '</li>',
            )
            .join('\n') +
          '\n</ol>'
        );
      }
    },
    [
      ['tonart', 'Tonart für die Stufen, zum Beispiel E-Moll (leer = automatisch)', 'text'],
      ['merksatz', 'Merksatz unter den Schrittzeichen'],
      ['vorlage', 'Vorgeschlagene Schritte als HTML zum Ändern zeigen'],
    ],
  );
})();
