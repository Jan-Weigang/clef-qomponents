// Aufgabentyp „Schrittweise erklären“: Ein Beispiel baut sich Schritt für Schritt auf.
//   <qlef-schritte>
//     <script type="application/xml"> … MusicXML … </script>
//     <ol>
//       <li data-add="ton:1">Text zum Schritt</li>
//       <li data-add="terz:1 quinte:1 name:1">…</li>
//     </ol>
//   </qlef-schritte>
// Ohne <ol> und bei hochgeladenen Stücken schlägt die Engine die Schritte selbst vor.
//
// Eine Spalte ist ein Einsatz: alle Noten, die gleichzeitig beginnen, über alle Notenzeilen. Gezählt wird ab 1, Pausen zählen nicht.
// data-add und data-remove nennen Teile als „teil:spalten“, z. B. „ton:2-8 name:1,3“. Ohne Spalten gilt der Teil für alle.
//   ton, terz, quinte, septime (Töne der Spalte von unten nach oben), alle (die ganze Spalte),
//   tonname, stufe, name (Akkordname), zahl (Nummer der Spalte, bis die Stufe an ihre Stelle tritt), schritt (Zeichen zwischen dieser und der vorigen Spalte)
// data-update="1:Em" nennt das Ziel, den Weg dorthin findet die Engine: Jeder Ton wandert zu seinem neuen Platz.
//   1:Em Akkord in Grundstellung, 1:Em/H mit Basston, 1:E4+H4+G5 genau diese Töne, 1-8:F-Dur Tonleiter vom Grundton bis zur Oktave. Mehrere mit Leerzeichen.
//   Erst die Bewegung, dann erscheint oder verschwindet, was im selben Schritt in data-add und data-remove steht. Regeln in core/targets.js
// data-color="1-3": Diese Töne bekommen Farben, und mit ihnen alle gleichen Töne im Beispiel
// data-play="1-7": Diese Spalten klingen, sonst die neuen. data-play="" lässt den Schritt stumm
// data-tempo="80": im notierten Rhythmus, Viertel = 80 (leer: Tempo des Stücks). Sonst sind alle Spalten gleich lang: 0,43 s, mit Akkorden 0,9 s
// Attribute zusätzlich zu <qlef-notenblatt>: namen="Em F♯° *" und stufen="i ii° *" ersetzen die Vorschläge (ein Eintrag pro Spalte, * = nichts),
//   merksatz="Gustav Gans …" (ein Wort unter jedem Schrittzeichen der Tonleiter, bleibt bei seinen Tönen; ohne Wert wählt die Engine den passenden),
//   farben="4 3 0 1" (eigene Farbnummer pro Spalte für data-color, gleicher Ton = gleiche Nummer, Farbverlauf wie bei <qlef-notenblatt notenfarben>),
//   tonart="E-Moll" (Bezug der Stufen), leiter="1-8" (Spalten der Tonleiter für merksatz und zahl), vorlage (zeigt die Schritte als HTML zum Kopieren und Ändern)
(function () {
  var TOENE = ['ton', 'terz', 'quinte', 'septime'],
    WEG = 1100,
    PAUSE = 250,
    // Gehört zu einer Fassung des Notenbilds, die übrigen liegen in this.fassungen bereit
    FASSUNG = ['osmd', 'toene', 'spalten', 'klaenge', 'lied', 'zeilen', 'extra', 'schild', 'namen', 'stufen', 'worte'],
    A = QLEF.analyse,
    // Beschriftung unter den Noten von oben nach unten: Höhe der Reihe und Schriftgröße
    REIHEN = { schritt: [24, 13], tonname: [22, 16], stufe: [31, 25], name: [21, 16] },
    STIL =
      QLEF.Ablauf.stil +
      '.herkunft{margin:10px 0 0;font-size:.85em}' +
      '.noten .osmd-chord-symbol{display:none}.noten .verdeckt{opacity:0}.noten .neu{fill:var(--neu)}.noten .farbig{--tonfarbe:hsl(var(--farbton) 80% var(--tonhell));fill:var(--tonfarbe)}' +
      '.noten .schild{fill:currentColor;stroke:none;text-anchor:middle;font-family:var(--schrift)}.noten .schild.neu{fill:var(--neu)}' +
      '.noten .schild.farbig{fill:var(--tonfarbe)}' +
      '.noten .linie{stroke:currentColor;fill:none}.noten .linie.neu{stroke:var(--neu);fill:none}' +
      'textarea{display:block;box-sizing:border-box;width:100%;height:220px;margin-top:8px;font:14px/1.4 ui-monospace,monospace}' +
      '@media(prefers-reduced-motion:no-preference){.weich :is(.teil,.osmd-staffline){transition:opacity .35s}}' +
      '@media print{.noten .verdeckt:not(.ersetzt){opacity:1}}';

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
  // Akkordsymbole aus der Datei, Nummern wie in OSMD (ChordSymbolEnum)
  var SYMBOLE = {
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
  function klasse(x) {
    return ((QLEF.ziele.hoehe(x) % 12) + 12) % 12;
  }
  // Halbvermindert heißt hier m7♭5 wie in den Akkordsymbolen der Datei, sonst überall ø
  function akkord(namen) {
    var a = A.bestimme(namen);
    return a && a.zusatz === 'ø' ? Object.assign(a, { zusatz: 'm7♭5' }) : a;
  }
  // Stufe bezogen auf die Durtonleiter über demselben Grundton: In Moll heißt es also i, ♭III, ♭VI
  function stufe(a, grundton) {
    var i = (QLEF.analyse.platz(a.grund) - QLEF.analyse.platz(grundton) + 7) % 7,
      v = ((((A.hoehe(a.grund) - A.hoehe(grundton) - A.HALB[i]) % 12) + 18) % 12) - 6,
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
        var w = this.shadowRoot;
        w.appendChild(document.createElement('style')).textContent = STIL;
        this.ablauf = new QLEF.Ablauf(this, (k, richtung) => this.zeigeSchritt(k, richtung));
        this.nochmal = this.ablauf.hoerknopf('Anhören', () => {
          var k = this.ablauf.stand,
            wartet = this.ablauf.wartet;
          this.stoppe();
          if (wartet) this.ablauf.gesehen.delete(k); // noch einmal von vorn, also weiter warten
          this.fuehreVor(true);
        });
        // Steht der erste Schritt noch aus, zeigt „Weiter“ erst ihn, noch bevor der Ablauf den Klick bekommt. Ebenso der Punkt des aktuellen Schritts
        this.ablauf.leiste.addEventListener(
          'click',
          e => {
            if (!this.ausstehend) return;
            if (!this.ablauf.weiter.contains(e.target) && !e.target.closest('[aria-current]')) return;
            e.stopPropagation();
            this.fuehreVor();
          },
          true,
        );
        this.herkunft = document.createElement('p');
        this.herkunft.className = 'herkunft';
        this.feld.after(this.ablauf.texte, this.herkunft, this.ablauf.leiste);
        if (this.ist('vorlage')) {
          this.html = document.createElement('details');
          this.html.hidden = true;
          this.html.innerHTML =
            '<summary>Schritte als HTML</summary><textarea readonly aria-label="Schritte als HTML"></textarea>';
          w.appendChild(this.html);
        }
      }

      // ---------- Zeichnen ----------
      // Ein neues Stück erst verstehen und seine übrigen Fassungen laden, dann zeigen
      zeichne() {
        if (!this.osmd || !this.feld.clientWidth) return;
        if (!this.fassungen || !this.fassungen.some(f => f.osmd === this.osmd)) {
          this.feld.classList.remove('weich');
          this.osmd.zoom = +this.getAttribute('zoom') || 1;
          this.osmd.render();
          this.lies();
          this.plane();
          if (this.bilder.length > 1) {
            var o = this.osmd;
            this.laedt = o;
            this.feld.style.visibility = 'hidden';
            this.ladeFassungen().then(
              () => {
                if (this.laedt !== o) return;
                this.laedt = null;
                this.zeichne();
                this.feld.style.visibility = '';
              },
              e => {
                console.error('Noten:', e);
                this.feld.style.visibility = '';
              },
            );
            return;
          }
          this.laedt = null;
          this.feld.style.visibility = '';
        }
        if (this.laedt) return;
        super.zeichne();
      }
      vorLaden(text, o) {
        o.datei = o.datei || text;
        return super.vorLaden(text, o);
      }
      // Für jedes Bild aus data-update dasselbe Stück mit anderen Tönen
      ladeFassungen() {
        var xml = this.osmd.datei,
          orte = this.spalten.map((s, i) =>
            s.map((x, k) =>
              Object.assign({}, this.bilder[0].toene[i][k], {
                takt: x.takt,
                system: x.system,
                t: x.t - this.osmd.Sheet.SourceMeasures[x.takt].AbsoluteTimestamp.RealValue,
              }),
            ),
          );
        return Promise.all(
          this.fassungen.slice(1).map((f, i) => {
            var blatt = document.createElement('div'),
              o = this.neuesOsmd(blatt);
            f.blatt = blatt;
            f.osmd = o;
            o.datei = xml;
            o.OnXMLRead = t => this.vorLaden(t, o);
            return o.load(QLEF.umschreiben(xml, orte, this.bilder[i + 1].toene)).then(() => this.richte(o));
          }),
        );
      }
      zeichneNoten() {
        var F = this.fassungen;
        if (F.length === 1) {
          super.zeichneNoten();
          this.benenne(this.bilder[0]);
          this.zerlege();
          this.beschrifte(this.grenzen());
          return this.merke(0);
        }
        // Alle zugleich im Feld, denn messen lässt sich nur, was der Browser anzeigt. Die Höhe 0 hält die Seite ruhig
        F.forEach(f => {
          f.osmd.zoom = QLEF.rasterzoom(+this.getAttribute('zoom') || 1);
          f.blatt.style.cssText = 'height:0;overflow:hidden';
        });
        this.feld.replaceChildren(...F.map(f => f.blatt));
        QLEF.setzeGemeinsam(F.map(f => f.osmd));
        var G = F.map((f, i) => {
            this.osmd = f.osmd;
            this.lies();
            this.benenne(this.bilder[i]);
            this.zerlege();
            this.merke(i);
            return this.grenzen();
          }),
          G0 = G[0];
        // Die Beschriftung steht überall gleich tief
        G.forEach(g => {
          for (var z in g.tiefe) G0.tiefe[z] = Math.max(G0.tiefe[z] || 0, g.tiefe[z]);
          for (z in g.ende) G0.ende[z] = Math.max(G0.ende[z] || 0, g.ende[z]);
        });
        var W = F.map((f, i) => {
          Object.assign(this, f);
          var w = this.beschrifte(G0);
          this.merke(i);
          return w;
        });
        var klein = Math.min.apply(
          null,
          W.map(w => w.klein),
        );
        W.forEach(w => w.setze(klein));
        F.forEach(f => {
          f.blatt.style.cssText = '';
        });
        this.nimm(0);
      }
      merke(i) {
        FASSUNG.forEach(n => {
          this.fassungen[i][n] = this[n];
        });
      }
      // Diese Fassung ist zu sehen, und auch Antippen, Abspielen und Klaviatur richten sich nach ihr
      nimm(i) {
        var f = this.fassungen[i];
        FASSUNG.forEach(n => {
          this[n] = f[n];
        });
        this.fassung = i;
        if (this.fassungen.length < 2) return;
        var da = [].filter.call(this.feld.children, e => this.fassungen.some(x => x.blatt === e));
        if (da.length === 1) {
          if (da[0] !== f.blatt) da[0].replaceWith(f.blatt);
        } else this.feld.replaceChildren(f.blatt);
      }
      gezeichnet() {
        this.feld.classList.remove('weich');
        var aus = this.ausstehend,
          p = this.plan[0];
        if (this.plan.length) this.ablauf.gehe(this.ablauf.stand);
        // Was sich Ton für Ton aufbaut, fehlt am Anfang und erscheint mit dem ersten Klick. Sonst brächte „Anhören“ etwas, das schon da war.
        // Beim Drucken hat das Feld eine feste Breite, dann steht alles da
        if (aus && p && this.bautAuf(p)) {
          if (!this.feld.style.width) {
            this.raeumeAb(p);
            this.male();
          }
          this.ausstehend = true;
        }
        this.werdeWeich();
      }
      // Erst danach weich überblenden, sonst blitzt beim Öffnen kurz alles auf
      werdeWeich() {
        this.feld.getBoundingClientRect();
        requestAnimationFrame(() => {
          if (!this.bewegung) this.feld.classList.add('weich');
        });
      }
      // Einmal pro Stück: Schritte bestimmen, Texte anlegen, Platz für Beschriftung und wandernde Töne schaffen
      plane() {
        this.ordne();
        this.deute();
        var nr = 0;
        this.bilder = [
          {
            toene: this.spalten.map(s => s.map(x => ({ n: x.name, o: x.oktave, id: ++nr }))),
            namen: this.namen,
            stufen: this.stufen,
          },
        ];
        this.antwort = null;
        this.antwort = this.vorschlag();
        var ol = this.hochgeladen ? null : this.querySelector('ol'),
          L = ol && ol.querySelectorAll(':scope>li'),
          art = this.hochgeladen ? 'moeglich' : L && L.length ? '' : 'vorschlag',
          roh = art ? this.schrittvorschlag() : [].map.call(L, l => Object.assign({ text: l.innerHTML }, l.dataset));
        this.plan = [];
        this.ausstehend = true; // der erste Schritt war noch nicht zu sehen
        roh.forEach(p => this.plan.push(this.pruefe(p, this.plan[this.plan.length - 1])));
        this.fassungen = this.bilder.map((b, i) => (i ? {} : { osmd: this.osmd, blatt: this.feld.firstElementChild }));
        this.ablauf.fuelle(this.plan.map(p => p.text));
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
        var da = (this.teilarten = {});
        this.plan.forEach(p =>
          p.neu.forEach(t => {
            da[t.split(':')[0]] = 1;
          }),
        );
        if (da.zahl) da.stufe = 1;
        this.reihen = Object.keys(REIHEN).filter(r => da[r]);
        this.worte = da.schritt ? this.merkworte() : [];
        this.richte(this.osmd);
      }
      // Platz im Notenbild, bevor OSMD es zeichnet
      richte(o) {
        var R = o.EngravingRules,
          unten = this.reihen.reduce((s, r) => s + this.reihenhoehe(r), 0) / 10,
          oben = this.bilder.length > 1 ? 3 : 0;
        R.RenderChordSymbols = false;
        R.RenderMeasureNumbers = false;
        R.PageBottomMargin = 1 + unten;
        R.PageTopMargin = 1 + oben;
        R.MinSkyBottomDistBetweenSystems += unten + oben;
        R.MinimumDistanceBetweenSystems += unten + oben;
        // Drei Tonnamen nebeneinander brauchen mehr Platz als ein Akkord
        if (this.teilarten.tonname && this.bilder.some(b => b.toene.some(s => s.length > 2)))
          R.VoiceSpacingAddendVexflow += 1.5;
        // Wörter brauchen Platz: Die Zeile nutzt dann die ganze Breite
        if (this.worte.length) R.StretchLastSystemLine = true;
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
          s.forEach(x => {
            x.sp = i + 1;
          });
        });
      }
      // Akkorde und Stufen: Angaben der Lehrkraft, dann Akkordsymbole der Datei, dann Vorschlag aus den Tönen
      deute() {
        var fest = n => (this.hochgeladen || !this.hasAttribute(n) ? null : this.getAttribute(n).trim().split(/\s+/)),
          symbole = {},
          P = x => A.name(A.stammton(x.FundamentalNote), x.AccidentalHalfTones);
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
      // Was im Bild steht: Jeder Ton bekommt seine id, dazu die Namen und Stufen dieses Bilds
      benenne(bild) {
        this.ordne();
        this.spalten.forEach((s, i) => {
          var frei = bild.toene[i].slice();
          s.forEach(x => {
            var j = frei.findIndex(y => y.n === x.name && y.o === x.oktave);
            x.id = (frei.splice(Math.max(j, 0), 1)[0] || {}).id;
          });
        });
        this.namen = bild.namen;
        this.stufen = bild.stufen;
        this.worte = this.teilarten.schritt ? this.merkworte() : [];
      }
      // Ein Wort pro Schritt der Tonleiter: worte[j] gehört zum Schritt vor Spalte leiter[j].
      // Eigene Wörter gehören zu dem Ton, bei dem der Schritt beginnt, und wandern mit ihm.
      merkworte() {
        if (!this.ist('merksatz')) return [];
        var w = this.hochgeladen ? '' : this.wert('merksatz').trim(),
          L = this.leiter.map(i => this.spalten[i - 1][0]);
        if (!w) return [''].concat(QLEF.merksatz(L.slice(1).map((x, i) => x.m - L[i].m)));
        w = w.split(/\s+/);
        var ab = this.leiter.map(i => this.bilder[0].toene[i - 1][0].id);
        return [''].concat(L.slice(0, -1).map((x, i) => w[x.id ? ab.indexOf(x.id) : i] || ''));
      }
      reihenhoehe(r) {
        return REIHEN[r][0] + (r === 'schritt' && this.worte.length > 1 ? 17 : 0);
      }
      // „ton:2-8 name:1“ wird zu ['t5',…,'name:1'], nur was es in diesem Bild gibt. t5 ist der Ton mit der id 5
      teile(t, bild) {
        var l = [];
        (t || '')
          .split(/\s+/)
          .filter(Boolean)
          .forEach(s => {
            var q = s.split(':'),
              k = TOENE.indexOf(q[0]);
            if (k < 0 && q[0] !== 'alle' && !REIHEN[q[0]] && q[0] !== 'zahl')
              return console.warn('qlef-schritte: unbekannter Teil „' + q[0] + '“');
            (q[1] ? spalten(q[1]) : bild.toene.map((x, i) => i + 1)).forEach(i => {
              var S = bild.toene[i - 1];
              if (!S) return;
              if (q[0] === 'alle') S.forEach(x => l.push('t' + x.id));
              else if (k >= 0) {
                if (S[k]) l.push('t' + S[k].id);
              } else l.push(q[0] + ':' + i);
            });
          });
        return l;
      }
      // In welcher Spalte steht dieser Teil?
      ort(t, bild) {
        return t[1] >= '0' && t[1] <= '9'
          ? bild.toene.findIndex(s => s.some(x => x.id === +t.slice(1))) + 1
          : +t.split(':')[1];
      }
      // Ein Schritt als Zustand: bild (Nummer in this.bilder), da (alles Sichtbare), farben (Farbton je Ton), weg dorthin in wege
      pruefe(p, vor) {
        vor = vor || { bild: 0, da: {}, farben: {} };
        var alt = this.bilder[vor.bild],
          Z = QLEF.ziele(alt.toene, p.update),
          da = Object.assign({}, vor.da);
        if (Z.fehler) console.warn('qlef-schritte: data-update=' + Z.fehler);
        var wege = [],
          b = alt;
        Z.bilder.forEach((t, i) => {
          b = this.neuesBild(b, t, i === Z.bilder.length - 1 ? Z.namen : {});
          // Ein neuer Ton erscheint, wenn seine Spalte schon zu sehen ist
          t.forEach((s, j) => {
            if (alt.toene[j].some(x => da['t' + x.id]))
              s.forEach(x => {
                if (!alt.toene[j].some(y => y.id === x.id)) da['t' + x.id] = 1;
              });
          });
          wege.push(this.bilder.indexOf(b));
        });
        var q = {
          text: p.text,
          // Solange noch nichts da ist, wäre alles neu. Hervorheben hilft erst danach
          betont: Object.keys(vor.da).length > 0,
          neu: this.teile(p.add, b),
          farbe: spalten(p.color).filter(i => this.spalten[i - 1]),
          tempo: p.tempo,
          roh: p,
          bild: this.bilder.indexOf(b),
          wege: wege,
          unterwegs: Object.assign({}, da), // während der Bewegung zu sehen
          farben: this.faerbe(vor.farben, alt, b),
        };
        q.farbenVorher = Object.assign({}, q.farben);
        this.teile(p.remove, b).forEach(t => {
          delete da[t];
        });
        q.neu.forEach(t => {
          da[t] = 1;
        });
        q.da = da;
        q.farbe.forEach(i => b.toene[i - 1].forEach(x => this.faerbeGleiche(q.farben, x, b)));
        q.orte = {};
        q.neu.forEach(t => {
          q.orte[t] = this.ort(t, b);
        });
        var S = spalten(p.play).filter(i => this.spalten[i - 1]);
        if (p.play === undefined) {
          S = q.neu
            .filter(t => !/:/.test(t))
            .map(t => q.orte[t])
            .concat(Z.fehler ? [] : Z.spalten, q.farbe)
            .filter((i, j, l) => l.indexOf(i) === j)
            .sort((x, y) => x - y);
        }
        q.spiel = S;
        return q;
      }
      // Bild mit diesen Tönen, dasselbe wie vorher, wenn es das schon gibt. Wo andere Töne stehen, gelten neue Namen und Stufen.
      neuesBild(vor, toene, namen) {
        var b = {
          toene: toene,
          namen: vor.namen.slice(),
          stufen: vor.stufen.slice(),
        };
        toene.forEach((s, i) => {
          var N = l => l.map(x => x.n),
            gleich = N(s).sort().join() === N(vor.toene[i]).sort().join(),
            a = akkord(N(s).filter(Boolean));
          if (!gleich) {
            b.namen[i] = a ? a.grund + a.zusatz : '';
            b.stufen[i] = a && this.tonart ? stufe(a, this.tonart.grund) : '';
          }
          if (namen[i + 1]) b.namen[i] = namen[i + 1];
        });
        var s = JSON.stringify(b),
          da = this.bilder.find(x => JSON.stringify(x) === s);
        if (!da) this.bilder.push((da = b));
        return da;
      }
      // Farbton je Tonhöhe: eigene Nummern wie bei <qlef-notenblatt notenfarben>, sonst möglichst verschiedene Farben
      farbton(p) {
        var weitere = () => {
          var h = (200 + this.farbtoene.anzahl++ * 137.5) % 360;
          return h > 10 && h < 50 ? h + 40 : h; // kein Orange, so leuchtet das Abspielen
        };
        if (!this.farbtoene || this.farbtoene.von !== this.bilder[0]) {
          var E = this.hochgeladen ? [] : zahlen(this.wert('farben')),
            gross = Math.max.apply(null, E.concat(1)),
            T = (this.farbtoene = { von: this.bilder[0], anzahl: 0 });
          this.bilder[0].toene.forEach((s, i) =>
            s.forEach(x => {
              if (!x.n) return;
              var k = klasse(x);
              if (T[k] === undefined) T[k] = weitere();
              if (E[i] >= 0) T[k] = QLEF.farbton((100 / gross) * E[i]);
            }),
          );
        }
        var F = this.farbtoene;
        if (F[p] === undefined) F[p] = weitere();
        return F[p];
      }
      faerbeGleiche(farben, x, bild) {
        if (!x.n) return;
        var f = farben[x.id] === undefined ? this.farbton(klasse(x)) : farben[x.id];
        bild.toene.forEach(s =>
          s.forEach(y => {
            if (y.n && klasse(y) === klasse(x)) farben[y.id] = f;
          }),
        );
      }
      // Ein Ton nimmt seine Farbe mit. Wird er zu einem, der schon eine andere hat, gilt die
      faerbe(farben, alt, neu) {
        var aus = {},
          vorher = {},
          fest = {};
        alt.toene.forEach(s =>
          s.forEach(x => {
            vorher[x.id] = x.n;
          }),
        );
        neu.toene.forEach(s =>
          s.forEach(x => {
            if (x.n && vorher[x.id] === x.n && farben[x.id] !== undefined) fest[klasse(x)] = farben[x.id];
          }),
        );
        neu.toene.forEach(s =>
          s.forEach(x => {
            var f = x.n && fest[klasse(x)] !== undefined ? fest[klasse(x)] : farben[x.id];
            if (f !== undefined) aus[x.id] = f;
          }),
        );
        return aus;
      }

      // ---------- SVG in Teile zerlegen (nach jedem Zeichnen neu) ----------
      zerlege() {
        var svg = this.toene[0] ? this.toene[0].el.ownerSVGElement : this.feld.querySelector('svg'),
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
        this.zeilen = [];
        // Ein Klang ist ein SVG-Notenzeichen mit einem oder mehreren Köpfen
        this.spalten.forEach(s =>
          s.forEach(x => {
            var b = x.kopf.getBBox();
            x.x0 = b.x + b.width / 2;
            x.y0 = b.y + b.height / 2;
            x.b = b.width;
            x.teile = [x.kopf];
            x.vorzeichen = [];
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
              if (r) {
                k.enden = [r.y, r.y + r.height];
                k.mitte = r.x + r.width / 2;
              }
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
            if (P.length !== M.length || M[i].getCategory() === 'accidentals') x.vorzeichen.push(p);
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
      // Tiefster Punkt und rechtes Ende jeder Druckzeile
      grenzen() {
        var g = { tiefe: {}, ende: {} };
        this.spalten.forEach(s =>
          s.forEach(x => {
            var b = x.el.closest('.osmd-staffline').getBBox(),
              z = this.zeile(x);
            g.ende[z] = Math.max(g.ende[z] || 0, b.x + b.width);
            g.tiefe[z] = Math.max(g.tiefe[z] || 0, b.y + b.height);
          }),
        );
        return g;
      }
      // Reihen unter jeder Druckzeile. schild['tonname:3'] = SVG-Element
      // Ergebnis: klein (so weit müssen die Wörter schrumpfen) und setze(klein)
      beschrifte(grenzen) {
        var ende = grenzen.ende,
          alt = this.spalten.map(s => this.zeile(s[0])),
          X = this.spalten.map(s => s[0].x0),
          schild = (this.schild = {}),
          ab = [],
          Y = alt.map(z => grenzen.tiefe[z]);
        this.spalten.forEach((s, i) => {
          if (i) ab.push(alt[i] === alt[i - 1] ? X[i] - X[i - 1] : ende[alt[i - 1]] - X[i - 1]);
        });
        // Mitte des Zeichens nach Spalte p. Am Zeilenumbruch steht es am Ende der oberen Zeile, hinter der letzten Note.
        // Mit mehreren Fassungen auf ganzen Bildpunkten, damit das Zeichen beim Wandern gleich scharf bleibt
        var punkte = this.osmd.zoom * (window.devicePixelRatio || 1),
          mitte = p => {
            var m = ((alt[p + 1] === alt[p] ? X[p + 1] : ende[alt[p]]) + X[p]) / 2;
            return this.fassungen.length > 1 ? Math.round(m * punkte) / punkte : m;
          };
        var breit = Math.max(10, Math.min.apply(null, ab.concat(70)) / 2 - 5),
          start = this.leiter[0] || 1,
          woerter = [];
        this.spalten.forEach((s, i) => {
          var y = Y[i] + 4,
            oben = i ? Y[i - 1] - Y[i] : 0,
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
              schild[art + n].ort = { x: X[i], y: y };
            }
          };
          this.reihen.forEach(r => {
            if (r === 'schritt') {
              // Gleiche Zeichen wie in der Musiktheorie üblich: Winkel = Halbton, eckige Klammer = Ganzton, sonst die Zahl der Halbtöne
              var v = this.spalten[i - 1],
                h = v && Math.abs(s[0].m - v[0].m);
              if (h) {
                var z = y + oben,
                  m = mitte(i - 1),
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
                // Woran man das Zeichen in einer anderen Fassung wiedererkennt
                g.ort = { x: m, y: z, art: [v[0].id, h, w].join() };
              }
            } else if (r === 'stufe') {
              text('stufe', this.stufen[i], r);
              text('zahl', String(i + 2 - start), r);
            } else text(r, r === 'name' ? this.namen[i] : ' ', r);
            y += this.reihenhoehe(r);
          });
        });
        // Wörter kleiner, wenn sie sonst zusammenstoßen
        var klein = 1,
          W = woerter.map(g => {
            var t = g.lastChild,
              b = t.getBBox();
            return { t: t, b: b.width, m: b.x + b.width / 2, y: b.y };
          }),
          setze = k => W.forEach(w => w.t.setAttribute('font-size', Math.max(8, 14 * k)));
        W.forEach((w, j) => {
          var v = W[j - 1];
          if (v && Math.abs(v.y - w.y) < 1 && w.m > v.m) klein = Math.min(klein, (w.m - v.m - 5) / ((w.b + v.b) / 2));
        });
        setze(klein);
        return { klein: klein, setze: setze };
      }

      // ---------- Zustand ----------
      // Alles, was nach Schritt k zu sehen ist
      setze(k) {
        var p = this.plan[k];
        this.jetzt = p;
        this.da = Object.assign({}, p.da);
        this.farben = Object.assign({}, p.farben);
        if (this.fassung !== p.bild || !this.feld.contains(this.extra)) this.nimm(p.bild);
      }
      male() {
        if (!this.plan.length) return;
        var frisch = {},
          da = this.da,
          ein = (e, an) => {
            e.classList.add('teil');
            e.classList.toggle('verdeckt', !an);
          };
        if (this.jetzt.betont)
          this.jetzt.neu.forEach(t => {
            frisch[t] = 1;
          });
        this.spalten.forEach(s =>
          s.forEach(x => {
            var f = this.farben[x.id];
            x.da = !!da['t' + x.id];
            x.neu = frisch['t' + x.id];
            x.teile.forEach(e => {
              ein(e, x.da);
              e.classList.toggle('neu', !!x.neu && f === undefined);
              e.classList.toggle('farbig', f !== undefined);
              if (f !== undefined) e.style.setProperty('--farbton', f);
            });
          }),
        );
        this.klaenge.forEach(k => this.maleKlang(k, ein));
        this.zeilen.forEach((z, i) => {
          var an = !i || !z.spalten.length || z.spalten.some(s => s.some(x => x.da));
          z.teile.forEach(e => e.classList.toggle('verdeckt', !an));
        });
        this.lied.forEach(l => ein(l.el, l.ganz ? l.toene.every(x => x.da) : l.toene.some(x => x.da)));
        for (var n in this.schild) {
          var q = n.split(':'),
            i = +q[1],
            e = this.schild[n],
            s = this.spalten[i - 1];
          if (q[0] === 'tonname') {
            var l = s.filter(t => t.da && t.name).sort((a, b) => a.m - b.m),
              f = l.length === 1 ? this.farben[l[0].id] : undefined;
            if (l.length) e.textContent = l.map(t => t.name).join(' ');
            e.classList.toggle('farbig', f !== undefined);
            if (f !== undefined) e.style.setProperty('--farbton', f);
          }
          var weg = q[0] === 'zahl' && da['stufe:' + i];
          ein(e, da[n] && !weg);
          e.classList.toggle('ersetzt', q[0] === 'zahl');
          e.classList.toggle('neu', !!frisch[n]);
          e.querySelectorAll('.linie,.schild').forEach(c => c.classList.toggle('neu', !!frisch[n]));
        }
        this.markiere();
      }
      // Hals, Fähnchen und Hilfslinien passen nur zum vollständigen Klang. Sonst einen eigenen Hals zeichnen.
      // k.hals: der sichtbare Hals mit Mitte x, oberem und unterem Ende
      maleKlang(k, ein) {
        var V = k.toene.filter(x => x.da),
          ganz = V.length === k.toene.length;
        if (k.stiel) ein(k.stiel, ganz);
        if (k.fahne) ein(k.fahne, ganz);
        k.hilfs.forEach(p => {
          var y = p.getBBox().y;
          ein(
            p,
            V.some(x => (y > k.unten ? x.y0 > y - 1 : x.y0 < y + 1)),
          );
        });
        var s = JSON.stringify(V.map(x => x.id));
        if (s === k.schluessel) return;
        k.schluessel = s;
        k.extra.textContent = '';
        k.hals = null;
        if (!k.enden || !V.length) return;
        if (ganz) {
          k.hals = { e: k.stiel, x: k.mitte, o: k.enden[0], u: k.enden[1] };
          return;
        }
        var Y = V.map(x => x.y0),
          fuss = (k.auf ? Math.max : Math.min).apply(null, Y),
          spitze = k.enden[k.auf ? 0 : 1],
          x = V[0].x0 + (V[0].b / 2 - 0.7) * (k.auf ? 1 : -1);
        k.hals = {
          e: neu('path', { 'class': 'linie', d: 'M' + x + ' ' + fuss + 'V' + spitze, 'stroke-width': 1.5 }, k.extra),
          x: x,
          o: Math.min(fuss, spitze),
          u: Math.max(fuss, spitze),
        };
      }

      // ---------- Schritte ----------
      zeigeSchritt(k, richtung) {
        this.stoppe();
        this.ausstehend = false;
        this.nochmal.disabled = !this.plan[k].spiel.length;
        // Auch nach einem Sprung beginnt der Schritt dort, wo der vorige aufhört
        if (richtung > 0) {
          this.setze(k - 1);
          return this.fuehreVor();
        }
        var n = this.plan[k + 1];
        if (richtung < 0 && n.wege.length && !QLEF.ruhig()) {
          var halt = this.spieler.beginne(() => this.zeigeStand(k));
          return this.wandle(
            n.wege.slice(0, -1).reverse().concat(this.plan[k].bild),
            n.unterwegs,
            n.farbenVorher,
            halt,
          );
        }
        this.setze(k);
        this.male();
      }
      // Schritt k fertig, auch mitten aus der Bewegung heraus
      zeigeStand(k) {
        if (this.bewegung) this.bewegung();
        this.setze(k);
        this.male();
        this.laeuftMit = false;
        this.klingt([]);
      }
      // Auch der Play-Knopf über den Noten baut den ersten Schritt auf, wenn er noch aussteht
      spiele(toene, fertig) {
        if (this.ausstehend && !toene) return this.fuehreVor(true, fertig);
        return super.spiele(toene, fertig);
      }
      // Erscheint in diesem Schritt eine Spalte nach der anderen?
      bautAuf(p) {
        return p.spiel.length > 1 && (p.neu.some(t => !/:/.test(t)) || p.farbe.length > 0);
      }
      // Was erst mit seiner Spalte erscheint, ist am Anfang noch nicht da
      raeumeAb(p) {
        p.neu.forEach(t => {
          if (p.spiel.indexOf(p.orte[t]) >= 0) delete this.da[t];
        });
        if (p.farbe.length) this.farben = Object.assign({}, p.farbenVorher);
      }
      // Den Schritt aufbauen: erst wandern, dann erscheinen neue Töne, sobald ihre Spalte klingt
      fuehreVor(nochmal, fertig) {
        this.ausstehend = false;
        var k = this.ablauf.stand,
          p = this.plan[k],
          S = p.spiel,
          klang = null,
          aufbauen = this.bautAuf(p);
        var halt = this.spieler.beginne(() => {
          if (klang) klang();
          this.zeigeStand(k);
          this.ablauf.beende(k);
          if (fertig) fertig();
        });
        this.ablauf.beginne(k);
        this.klingt([]);
        var spiele = () => {
          if (!S.length) return halt();
          this.setze(k);
          if (aufbauen) this.raeumeAb(p);
          this.male();
          var F,
            liste = [].concat
              .apply(
                [],
                S.map(i => this.spalten[i - 1]),
              )
              .filter(x => p.da['t' + x.id]);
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
            var D = Z.length < liste.length ? 900 : 430; // Akkorde brauchen mehr Zeit als einzelne Töne
            F = liste.map(x => ({ m: x.m, schlag: x.schlag, t: Z.indexOf(x.t) * D, d: D, noten: [x] }));
          }
          if (!F.length) return halt();
          this.laeuftMit = !aufbauen && F.some(x => x.t !== F[0].t);
          var h = QLEF.klang.folge(F, {
            ende: halt,
            zeig: l => {
              if (this.spieler.halt !== halt) return;
              var X = [].concat.apply(
                [],
                l.map(x => x.noten),
              );
              if (aufbauen && X.length) {
                X.forEach(x => {
                  p.neu.forEach(t => {
                    if (p.orte[t] === x.sp) this.da[t] = 1;
                  });
                  if (p.farbe.indexOf(x.sp) >= 0)
                    this.spalten.forEach(s =>
                      s.forEach(y => {
                        if (y.m % 12 === x.m % 12 && p.farben[y.id] !== undefined) this.farben[y.id] = p.farben[y.id];
                      }),
                    );
                });
                this.male();
              }
              this.klingt(X);
            },
          });
          klang = h;
        };
        if (!p.wege.length || nochmal || QLEF.ruhig()) return spiele();
        this.wandle(p.wege, p.unterwegs, p.farbenVorher, spiele);
      }
      // Von einer Fassung zur nächsten. Die neue ist sofort da, aber jeder Ton beginnt dort, wo er vorher stand, und wandert an seinen Platz
      wandle(wege, da, farben, fertig) {
        this.feld.classList.remove('weich');
        this.klingt([]);
        var uhr = 0,
          los = i => {
            if (i === wege.length) {
              this.bewegung = null;
              this.werdeWeich();
              return fertig();
            }
            var alt = this.fassungen[this.fassung];
            this.nimm(wege[i]);
            this.da = Object.assign({}, da);
            this.farben = Object.assign({}, farben);
            this.male();
            var B = this.bahnen(alt),
              halt = QLEF.bewege(
                WEG,
                p => B.forEach(f => f(p)),
                () => {
                  uhr = setTimeout(() => los(i + 1), i === wege.length - 1 ? 0 : PAUSE);
                },
              );
            this.bewegung = () => {
              halt();
              clearTimeout(uhr);
              B.forEach(f => f(1));
              this.bewegung = null;
              this.werdeWeich();
            };
          };
        los(0);
      }
      // Je Teil eine Funktion: wo steht er nach dem Anteil p des Wegs? Bei p = 1 ist alles wieder, wie OSMD es gezeichnet hat
      bahnen(alt) {
        var B = [],
          ort = {},
          punkte = this.osmd.zoom * (window.devicePixelRatio || 1),
          // Waagerecht nur ganze Bildpunkte, damit Hälse unterwegs nicht zwischen scharf und unscharf flackern
          weg = (d, p) => Math.round(d * (1 - p) * punkte) / punkte,
          da = k => k && !k.classList.contains('verdeckt'),
          schiebe = (e, x, y) =>
            (Math.abs(x) > 0.01 || Math.abs(y) > 0.01) &&
            B.push(p => {
              if (p === 1) e.removeAttribute('transform');
              else e.setAttribute('transform', 'translate(' + weg(x, p) + ' ' + y * (1 - p) + ')');
            }),
          // Mit fill-opacity statt opacity, sonst legt der Browser den Teil auf eine eigene Ebene
          deckt = (e, f) =>
            B.push(p => {
              ['fill-opacity', 'stroke-opacity'].forEach(n => {
                if (p === 1) e.removeAttribute(n);
                else e.setAttribute(n, f(p));
              });
            }),
          kommt = e => deckt(e, p => Math.max(0, p * 4 - 3)),
          // Was es nur vorher gab, steht als Kopie da und verschwindet
          kopie = e => {
            var c = this.extra.appendChild(e.cloneNode(true));
            c.removeAttribute('id');
            B.push(p => {
              if (p === 1) c.remove();
            });
            return c;
          },
          geht = e => deckt(kopie(e), p => Math.max(0, 1 - p * 4)),
          // Text wechselt auf halbem Weg
          wechselt = (e, t) => {
            var n = e.textContent;
            if (n === t) return;
            deckt(e, p => Math.abs(2 * p - 1));
            B.push(p => {
              e.textContent = p < 0.5 ? t : n;
            });
          },
          vorher = {},
          nachher = {},
          bewegt = x => vorher[x.id] && (Math.abs(ort[x.id].y) > 0.5 || vorher[x.id].name !== x.name);
        alt.spalten.forEach(s =>
          s.forEach(x => {
            if (x.da) vorher[x.id] = x;
          }),
        );
        this.spalten.forEach(s =>
          s.forEach(x => {
            if (!x.da) return;
            nachher[x.id] = x;
            var a = vorher[x.id];
            ort[x.id] = a ? { x: a.x0 - x.x0, y: a.y0 - x.y0 } : { x: 0, y: 0 };
            if (!a) return x.teile.forEach(kommt);
            // Dasselbe Vorzeichen wandert mit. Sonst verschwindet das alte und das neue erscheint
            var gleich = a.name === x.name && a.vorzeichen.length === x.vorzeichen.length;
            x.teile.forEach(e => {
              if (gleich || x.vorzeichen.indexOf(e) < 0) schiebe(e, ort[x.id].x, ort[x.id].y);
              else kommt(e);
            });
            if (!gleich) a.vorzeichen.forEach(geht);
            if (bewegt(x) && this.farben[x.id] === undefined)
              x.teile.forEach(e =>
                B.push(p => {
                  var f = Math.min(1, p * 5, (1 - p) * 5);
                  e.style.fill = p === 1 ? '' : 'color-mix(in srgb,var(--neu) ' + 100 * f + '%,currentColor)';
                }),
              );
          }),
        );
        for (var id in vorher) if (!nachher[id]) vorher[id].teile.forEach(geht);
        var wo = (x, p) => ({ x: x.x0 + weg(ort[x.id].x, p), y: x.y0 + ort[x.id].y * (1 - p) });
        // Der Hals hängt in jedem Moment an den Köpfen: am äußersten Kopf angesetzt, übliche Länge über den letzten hinaus.
        // Die Seite wechselt er schlagartig, sobald die Köpfe über die Mittellinie rücken.
        var mass = (k, V) => {
          var Y = V.map(x => x.y0),
            o = Math.min.apply(null, Y),
            u = Math.max.apply(null, Y),
            h = k.hals,
            auf = o - h.o > h.u - u;
          return { auf: auf, fuss: auf ? h.u - u : h.o - o, lang: auf ? o - h.o : h.u - u, seite: h.x - V[0].x0 };
        };
        this.klaenge.forEach(k => {
          // Gemessen wird nur an Tönen, die es vorher und nachher gibt. Kommt oben einer dazu, wächst der Hals langsam
          var V = k.toene.filter(x => x.da && vorher[x.id]),
            a = V.length && vorher[V[0].id].klang;
          if (!k.hals) return;
          if (!a || !a.hals) return kommt(k.hals.e);
          V = V.filter(x => vorher[x.id].klang === a);
          var h1 = mass(k, V),
            h0 = mass(
              a,
              V.map(x => vorher[x.id]),
            ),
            mitte = (k.oben + k.unten) / 2,
            // Auf welcher Seite gehört der Hals hin? Passt die neue schon am Anfang, wechselt er auf halbem Weg
            neueSeite = Y => (Math.min.apply(null, Y) + Math.max.apply(null, Y)) / 2 > mitte + 0.5 === h1.auf,
            sofort = neueSeite(V.map(x => wo(x, 0).y)),
            fest = V.every(x => !ort[x.id].x && !ort[x.id].y) && Math.abs(h1.lang - h0.lang) < 0.01,
            H = k.hals,
            gleich = h0.auf === h1.auf,
            // Die Fahne passt nur zu ihrer Seite, für die andere bleibt so lange die alte
            fahne = da(k.fahne) && k.fahne,
            fahne0 = fahne && !gleich && da(a.fahne) && kopie(a.fahne);
          if (fest && gleich) return;
          B.push(p => {
            if (p === 1) {
              H.e.removeAttribute('transform');
              if (fahne) ['transform', 'visibility'].forEach(n => fahne.removeAttribute(n));
              return;
            }
            var K = V.map(x => wo(x, p)),
              Y = K.map(q => q.y),
              o = Math.min.apply(null, Y),
              u = Math.max.apply(null, Y),
              um = gleich || (sofort ? p > 0.5 : neueSeite(Y)),
              h = um ? h1 : h0,
              l = gleich ? h0.lang + (h1.lang - h0.lang) * p : h.lang,
              oben = h.auf ? o - l : o + h.fuss,
              unten = h.auf ? u + h.fuss : u + l,
              f = (unten - oben) / (H.u - H.o),
              dx = K[0].x + h.seite - H.x;
            H.e.setAttribute('transform', 'translate(' + dx + ' ' + (oben - H.o * f) + ') scale(1 ' + f + ')');
            if (fahne) {
              fahne.setAttribute('transform', 'translate(' + dx + ' ' + (h.auf ? oben - H.o : unten - H.u) + ')');
              fahne.setAttribute('visibility', um ? 'visible' : 'hidden');
              if (fahne0) {
                var x0 = K[0].x + h0.seite - a.hals.x;
                fahne0.setAttribute(
                  'transform',
                  'translate(' + x0 + ' ' + (h0.auf ? oben - a.hals.o : unten - a.hals.u) + ')',
                );
                fahne0.setAttribute('visibility', um ? 'hidden' : 'visible');
              }
            }
          });
        });
        // Hilfslinien stehen nur da, solange ein Kopf sie braucht
        var hilfslinie = (e, y, unten, V) =>
            B.push(p => {
              if (p === 1) return e.removeAttribute('visibility');
              var an = V.some(x => {
                var q = nachher[x.id] && wo(nachher[x.id], p);
                return q && (unten ? q.y > y - 2 : q.y < y + 2);
              });
              e.setAttribute('visibility', an ? 'visible' : 'hidden');
            }),
          schon = {},
          jede = (klaenge, tu) =>
            klaenge.forEach(k =>
              k.hilfs.filter(da).forEach(e => {
                var b = e.hoehe || (e.hoehe = e.getBBox());
                tu(e, b.y, b.y > k.unten, k, Math.round(b.x / 20) + ':' + Math.round(b.y));
              }),
            );
        jede(this.klaenge, (e, y, unten, k, s) => {
          schon[s] = 1;
          hilfslinie(e, y, unten, k.toene);
        });
        jede(alt.klaenge, (e, y, unten, k, s) => {
          if (!schon[s]) hilfslinie(kopie(e), y, unten, k.toene);
        });
        // Balken und Bögen passen erst wieder, wenn alle angekommen sind
        var still = x => vorher[x.id] && nachher[x.id] && !bewegt(nachher[x.id]) && Math.abs(ort[x.id].x) < 0.5,
          unruhig = l => l.ganz && da(l.el) && !l.toene.every(still);
        alt.lied.filter(unruhig).forEach(l => geht(l.el));
        this.lied.filter(unruhig).forEach(l => kommt(l.el));
        // Beschriftung: Der Name eines einzelnen Tons und die Schrittzeichen wandern mit, alles andere wechselt an seinem Platz
        var zeichen = {};
        for (var n in alt.schild) if (/^schritt/.test(n)) zeichen[alt.schild[n].ort.art] = alt.schild[n];
        for (n in this.schild) {
          var e = this.schild[n],
            q = n.split(':'),
            s = this.spalten[q[1] - 1],
            v = s.length === 1 && vorher[s[0].id];
          if (!da(e)) continue;
          if (q[0] === 'schritt') {
            var z = zeichen[e.ort.art];
            if (da(z)) {
              schiebe(e, z.ort.x - e.ort.x, z.ort.y - e.ort.y);
              delete zeichen[e.ort.art];
            } else kommt(e);
            continue;
          }
          var von = alt.schild[q[0] === 'tonname' && v ? 'tonname:' + v.sp : n];
          if (!von) kommt(e);
          else {
            if (q[0] === 'tonname') schiebe(e, von.ort.x - e.ort.x, von.ort.y - e.ort.y);
            wechselt(e, von.textContent);
          }
        }
        for (n in zeichen) if (da(zeichen[n])) geht(zeichen[n]);
        for (n in alt.schild) if (!this.schild[n] && !/^schritt/.test(n) && da(alt.schild[n])) geht(alt.schild[n]);
        return B;
      }

      // ---------- Antippen, Abspielen und Klaviatur kennen nur, was schon zu sehen ist ----------
      // Farbe heißt hier „neu“ oder „bewegt sich“. Was klingt, zeigt deshalb meist nur die Klaviatur.
      // In den Noten leuchtet es, wenn in einem Schritt mehrere Spalten nacheinander klingen, die schon alle dastehen: Sonst sähe man nicht, wo man ist
      leuchte(liste) {
        super.leuchte(this.laeuftMit ? liste : []);
      }
      get sichtbare() {
        return this.toene.filter(x => x.da);
      }
      // Die Klaviatur zeigt die Töne des Schritts, ohne neue Töne alles Sichtbare. Das gehört zur Erklärung und braucht kein tonvorrat.
      get zeigtTonvorrat() {
        return !!this.plan || super.zeigtTonvorrat;
      }
      markiere() {
        if (!this.plan) return super.markiere();
        var S = this.jetzt ? this.jetzt.spiel : [],
          V = this.sichtbare,
          l = V.filter(x => S.indexOf(x.sp) >= 0);
        super.markiere((l.length ? l : V).slice().sort((a, b) => a.t - b.t || a.m - b.m));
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
          ? [{ add: 'alle', text: 'Das ist das Beispiel.' }]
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
            add: 'alle:' + n + ' tonname:' + n,
            update: zurueck,
            play: String(n),
            text:
              (P.length ? 'Der nächste Akkord. ' : 'Bestimme zuerst die Töne. ') +
              'Von unten nach oben sind es ' +
              reihe(s.map(x => x.name)) +
              '.',
          });
          zurueck = '';
          // Umkehrung: Die unteren Töne wandern nach oben, bis der Grundton unten liegt
          var folge = l => n + ':' + l.map(x => x.name + x.oktave).join('+'),
            u = s.findIndex(x => x.name === a.grund),
            M = s
              .slice(u)
              .map(x => x.m)
              .concat(s.slice(0, u).map(x => x.m + 12));
          var terzen = s.length === a.toene.length && M.every((m, j) => !j || m - M[j - 1] === a.schritte[j - 1]);
          if (u && terzen) {
            zurueck = folge(s);
            var w = s.slice(0, u).map(x => x.name);
            P.push({
              update: folge(s.slice(u).concat(s.slice(0, u).map(x => ({ name: x.name, oktave: x.oktave + 1 })))),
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
              play: String(n),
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
            add: 'name:' + n,
            play: String(n),
            text:
              (u || !terzen ? '' : 'Die Töne liegen schon in Terzen übereinander, ' + a.grund + ' ist der Grundton. ') +
              'Die Abstände von unten nach oben sind ' +
              reihe(a.schritte) +
              ' Halbtöne. Das ist ' +
              a.satz +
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
          add: 'alle tonname name stufe',
          update: zurueck,
          play: '1-' + this.spalten.length,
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
          P = [{ add: 'alle', tempo: '', text: 'Hör dir das Stück an. Welche Tonleiter steckt darin?' }];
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
            add: 'tonname:' + k,
            color: k,
            text:
              (i ? 'Weiter geht es mit ' : 'Sammle jeden neuen Ton. Zuerst ' + (N.length > 1 ? 'kommen ' : 'kommt ')) +
              reihe(N) +
              '. Gleiche Töne bekommen überall dieselbe Farbe.',
          });
        }
        var V = Object.keys(da),
          ab = A.hoehe(g);
        V.sort((a, b) => ((A.hoehe(a) - ab + 12) % 12) - ((A.hoehe(b) - ab + 12) % 12));
        P.push({ play: '', text: 'Das ist der <b>Tonvorrat</b>: ' + V.join(' ') + '.' });
        P.push({
          play: String(n),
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
          play: '',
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
                ['update', 'add', 'remove', 'color', 'play', 'tempo']
                  .filter(k => p.roh[k] !== undefined && (p.roh[k] !== '' || k === 'play' || k === 'tempo'))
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
