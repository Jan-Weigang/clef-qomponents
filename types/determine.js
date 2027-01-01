// Aufgabentyp „Intervalle bestimmen“: Unter je zwei aufeinanderfolgenden Tönen einer Melodie steht ein Feld. Antippen öffnet die Auswahl.
//   <qlef-bestimmen checken fehler-markieren>…</qlef-bestimmen>              komplett, etwa „kleine Terz“
//   <qlef-bestimmen aufgabe="stufe hts name" checken>…                       Unteraufgaben nacheinander an denselben Noten
// Attribute:
//   aufgabe="hts"      nur Halbtonschritte, 0 bis 12
//   aufgabe="stufe"    nur grob: Prime bis Oktave
//   aufgabe="name"     komplett: Größe und Stufe (voreingestellt)
//                      Mehrere mit Leerzeichen, in dieser Reihenfolge: Ist eine richtig gecheckt, kommt die nächste, das Ergebnis bleibt im Feld stehen
//   checken            Knopf „Checken“, meldet nur richtig oder falsch. Bei mehreren Unteraufgaben ist er immer da
//   fehler-markieren   beim Checken werden falsche Felder rot, und es steht da, wie viele fehlen
// Gelesen wird die oberste Notenzeile, bei mehreren Tönen zugleich der höchste. Haltebögen zählen als ein Ton, Pausen trennen nicht.
// Intervalle über eine Oktave hinaus bekommen kein Feld. gesucht hat keine Wirkung, weil die Noten die Lösung eindeutig festlegen.
// Bei Halbtonschritten zählt der Klang, bei Stufe und Name die Schreibweise: F mit dem H darüber ist eine überm. Quarte, H mit dem F darüber eine verm. Quinte, egal welcher Ton zuerst kommt.
// Meldet qlef-bestimmt mit detail.aufgabe und detail.eingaben bei jeder Änderung.
(function () {
  var A = QLEF.analyse,
    GROESSEN = ['kleine', 'große', 'reine', 'verm.', 'überm.'],
    LANG = { 'verm.': 'verminderte', 'überm.': 'übermäßige' },
    // wort: Überschrift der Unteraufgabe, zeilen: Platz im Feld
    AUFGABEN = {
      stufe: { wort: 'Stufe', frage: 'Welche Stufe?', zeilen: 1 },
      hts: { wort: 'Halbtonschritte', frage: 'Wie viele Halbtonschritte?', zeilen: 1 },
      name: { wort: 'Genaues Intervall', frage: 'Welches Intervall genau?', zeilen: 2 },
    },
    STIL =
      '.strecke{stroke:var(--stimme-1);stroke-width:2;stroke-linecap:round;opacity:.75}.strecke.offen{stroke-width:4;opacity:1}' +
      '.feld{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;border:2px solid color-mix(in srgb,currentColor 45%,transparent);border-radius:4px;background:var(--papier);line-height:1.2;font-weight:700;white-space:nowrap;touch-action:manipulation}' +
      '.feld .plus{font-size:1.35em;line-height:1;opacity:.5}.feld .fest{font-weight:400}.feld[aria-expanded=true]{outline:3px solid var(--klang);outline-offset:1px}' +
      '.feld.falsch{border-color:var(--falsch);border-style:dashed}.feld.falsch .neu{color:var(--falsch)}' +
      '.teile{display:flex;flex-wrap:wrap;gap:4px 20px;margin:0 0 12px;padding:0;list-style:none}.teile li{opacity:.6}.teile [aria-current]{opacity:1;font-weight:700;box-shadow:0 3px var(--akzent)}.teile .fertig{opacity:1}' +
      QLEF.auswahl.stil +
      '.auswahl p{margin:0 0 8px;font-weight:700}.wahl{display:grid;grid-template-columns:repeat(var(--spalten),minmax(0,1fr));gap:6px;margin-bottom:12px}.wahl button{min-width:44px;height:44px;padding:0 8px;border:1px solid currentColor;background:none}.eng{padding:10px 8px}.eng .wahl{gap:4px}.eng .wahl button{min-width:0;padding:0 3px;font-size:15px}' +
      '.wahl button[aria-pressed=true]{background:var(--aktiv);color:var(--aktiv-schrift)}.auswahl .weg:disabled{opacity:.4;cursor:default}' +
      '@media print{.feld .plus{visibility:hidden}.teile{display:none}}';
  function neu(t, o, in_) {
    var n = document.createElement(t);
    for (var k in o) n[k] = o[k];
    return in_ ? in_.appendChild(n) : n;
  }
  function menge(n, einer, viele) {
    return n === 1 ? einer : n + ' ' + viele;
  }
  function hts(h, lang) {
    return h + (lang ? (h === 1 ? ' Halbtonschritt' : ' Halbtonschritte') : ' HTS');
  }

  QLEF.typ(
    'qlef-bestimmen',
    'Intervalle bestimmen',
    class extends QLEF.Aufgabe {
      aufbau() {
        var w = this.shadowRoot,
          alle = (this.getAttribute('aufgabe') || '')
            .toLowerCase()
            .split(/[\s,]+/)
            .filter(Boolean);
        this.aufgaben = alle.filter((a, i) => AUFGABEN[a] && alle.indexOf(a) === i);
        alle.forEach(a => {
          if (!AUFGABEN[a]) console.warn('qlef-bestimmen: aufgabe kennt „' + a + '“ nicht, nur stufe, hts und name');
        });
        if (!this.aufgaben.length) this.aufgaben = ['name'];
        neu('style', { textContent: STIL }, w);
        if (this.aufgaben.length > 1) {
          this.teile = neu('ol', { className: 'teile' });
          this.kopf.before(this.teile);
        }
        this.auswahl = neu('div', { className: 'auswahl' }, w);
        this.auswahl.setAttribute('role', 'group');
        this.box = QLEF.auswahl(this.auswahl);
        if (this.hasAttribute('checken') || this.teile) this.fussknopf('checken', 'Checken', () => this.checke());
        this.zurueckknopf('Eingaben löschen', () => {
          this.leere();
          this.male();
          this.melde_();
        });
        w.addEventListener('keydown', e => {
          if (e.key === 'Escape' && this.offen >= 0) {
            e.preventDefault();
            this.schliesse(true);
          }
        });
        this.daneben = e => {
          var p = e.composedPath();
          if (p.indexOf(this.auswahl) < 0 && !this.felder.some(f => p.indexOf(f) >= 0)) this.schliesse();
        };
        this.paare = [];
        this.felder = [];
        this.offen = -1;
        this.leere();
      }
      disconnectedCallback() {
        super.disconnectedCallback();
        if (this.box) this.schliesse();
      }
      // eingaben[aufgabe][Nummer des Paars]: stufe 0 bis 7, hts 0 bis 12, name {art,st}
      leere() {
        this.schliesse();
        this.eingaben = { stufe: [], hts: [], name: [] };
        this.schritt = 0;
        this.falsch = new Set();
        this.melde('');
      }
      get jetzt() {
        return this.aufgaben[this.schritt];
      }
      get fertige() {
        return this.aufgaben.slice(0, this.schritt);
      }
      get zeilen() {
        return this.aufgaben.reduce((n, a) => Math.max(n, this.zeilenBei(a)), 0);
      }
      // Der vollständige Name ersetzt die Stufe, die schon dasteht
      zeilenBei(a) {
        var l = this.aufgaben.slice(0, this.aufgaben.indexOf(a) + 1);
        return l.reduce((n, x) => n + (x === 'stufe' && l.indexOf('name') >= 0 ? 0 : AUFGABEN[x].zeilen), 0);
      }

      // ---------- Platz unter den Noten ----------
      // Unsichtbarer Liedtext unter jeder Note: OSMD rückt die Noten dann weit genug auseinander und lässt darunter Platz, auch bei Zeilenumbruch
      vorLaden(text, o) {
        text = super.vorLaden(text, o);
        var d = new DOMParser().parseFromString(text.trim(), 'application/xml');
        if (d.querySelector('parsererror')) return text;
        var wort = this.aufgaben.join() === 'hts' ? '12 HTS' : 'Sekunde',
          nr =
            Math.max.apply(
              null,
              [].map.call(d.querySelectorAll('lyric'), l => parseInt(l.getAttribute('number')) || 1).concat(0),
            ) + 1,
          ns = d.documentElement.namespaceURI;
        (o.namen = o.namen || new Set()).add(wort);
        this.platzvers = nr;
        var teil = d.querySelector('part');
        if (!teil) return text;
        teil.querySelectorAll('note').forEach(n => {
          if (
            !n.querySelector('pitch') ||
            n.querySelector('chord,grace,tie[type=stop]') ||
            +(n.querySelector('staff') || { textContent: 1 }).textContent > 1
          )
            return;
          for (var i = 0; i < Math.max(2, this.zeilen); i++) {
            var l = n.appendChild(d.createElementNS(ns, 'lyric'));
            l.setAttribute('number', nr + i);
            l.appendChild(d.createElementNS(ns, 'syllabic')).textContent = 'single';
            l.appendChild(d.createElementNS(ns, 'text')).textContent = wort;
          }
        });
        return new XMLSerializer().serializeToString(d);
      }
      // Oberkante des freien Platzes je Druckzeile, in Bildschirmkoordinaten. Der Liedtext selbst verschwindet.
      plaetze() {
        var oben = {};
        this.osmd.GraphicSheet.MeasureList.forEach(z =>
          z.forEach(m => {
            if (m)
              m.staffEntries.forEach(s =>
                s.LyricsEntries.forEach(g => {
                  var v = +g.LyricsEntry.VerseNumber,
                    n = g.GraphicalLabel.SVGNode;
                  if (!n || !(v >= this.platzvers)) return;
                  if (v === this.platzvers) {
                    var id = m.ParentMusicSystem.Id,
                      y = n.getBoundingClientRect().top;
                    oben[id] = Math.min(oben[id] === undefined ? 1e9 : oben[id], y);
                  }
                  n.style.display = 'none';
                }),
              );
          }),
        );
        return oben;
      }

      gezeichnet() {
        if (this.osmd !== this.stueck) {
          this.stueck = this.osmd;
          this.leere();
        }
        this.schliesse();
        // Ein Ton pro Moment: der höchste der obersten Zeile
        var M = [];
        this.toene.forEach(x => {
          if (x.m === undefined || x.pause || x.haelt || x.vorschlagsnote || x.system) return;
          var v = M[M.length - 1];
          if (v && Math.abs(v.t - x.t) < 1e-6) {
            if (x.m > v.m) M[M.length - 1] = x;
          } else M.push(x);
        });
        this.paare = M.slice(1)
          .map((y, i) => Object.assign({ x: M[i], y: y }, A.abstand(M[i], y)))
          .filter(p => p.st < 8 && p.h >= 0 && p.h <= 12 && (p.art || this.aufgaben.indexOf('name') < 0));
        if (this.paare.length < M.length - 1)
          console.warn(
            'qlef-bestimmen: ' +
              (M.length - 1 - this.paare.length) +
              ' Intervall(e) ohne Feld, weil sie größer als eine Oktave oder ungewöhnlich geschrieben sind',
          );
        if (!this.paare.length) this.melde('Hier gibt es keine Intervalle zum Bestimmen.');
        this.stelleFelder();
        this.male();
      }
      stelleFelder() {
        var svg = this.feld.querySelector('svg'),
          z = +this.getAttribute('zoom') || 1,
          oben = this.plaetze(),
          r = this.feld.getBoundingClientRect(),
          dx = this.feld.scrollLeft - r.left,
          dy = this.feld.scrollTop - r.top,
          breit = (this.aufgaben.join() === 'hts' ? 58 : 78) * z,
          hoch = (this.zeilen * 18 + (this.zeilen === 1 ? 22 : 12)) * z,
          mitte = x => {
            var k = x.kopf.getBoundingClientRect();
            return k.left + k.width / 2;
          };
        this.felder.forEach(f => f.remove());
        svg.querySelectorAll('.strecke').forEach(e => e.remove());
        this.strecken = [];
        var linie = (a, b, c, d, in_) => {
          var l = document.createElementNS(svg.namespaceURI, 'line');
          l.setAttribute('x1', a);
          l.setAttribute('y1', b);
          l.setAttribute('x2', c);
          l.setAttribute('y2', d);
          l.setAttribute('class', 'strecke');
          svg.appendChild(l);
          in_.push(l);
        };
        var ende = {}; // rechter Rand des vorigen Felds je Druckzeile, damit sich keine berühren
        this.felder = this.paare.map((p, i) => {
          var um = this.zeile(p.x) !== this.zeile(p.y),
            x = um ? mitte(p.y) - breit / 2 - 2 : (mitte(p.x) + mitte(p.y)) / 2,
            a = this.kopfort(svg, p.x),
            b = this.kopfort(svg, p.y),
            S = (this.strecken[i] = []);
          // Bei einem Zeilenumbruch kurz ansetzen und in der nächsten Zeile weiterführen, dort steht auch das Feld
          if (um) {
            linie(a.x + a.b * 0.8, a.y, a.x + a.b * 2, a.y, S);
            linie(b.x - b.b * 2, b.y, b.x - b.b * 0.8, b.y, S);
          } else linie(a.x + a.b * 0.8, a.y + (b.y - a.y) * 0.12, b.x - b.b * 0.8, b.y - (b.y - a.y) * 0.12, S);
          var id = this.zeile(p.y),
            links = Math.max(0, x - breit / 2 + dx, (ende[id] === undefined ? -9 : ende[id]) + 6);
          ende[id] = links + breit;
          var f = neu('button', { type: 'button' }, this.feld);
          f.style.cssText =
            'width:' +
            breit +
            'px;height:' +
            hoch +
            'px;font-size:' +
            15 * z +
            'px;left:' +
            links +
            'px;top:' +
            (oben[id] + 2 + dy) +
            'px';
          // Das Feld liegt über den Noten, sie sollen das Antippen nicht auch bekommen
          ['pointerdown', 'pointermove', 'pointerup'].forEach(n => f.addEventListener(n, e => e.stopPropagation()));
          f.addEventListener('click', e => {
            e.stopPropagation();
            if (this.offen === i) this.schliesse();
            else this.oeffne(i);
          });
          return f;
        });
      }

      // ---------- Felder ----------
      voll(e, a) {
        return a === 'name' ? !!e && e.art !== undefined && e.st !== undefined : e !== undefined;
      }
      male() {
        this.felder.forEach((f, i) => {
          var e = this.eingaben[this.jetzt][i],
            rot = this.falsch.has(i),
            sagt = [],
            zeile = (t, k) => neu('span', { textContent: t, className: k }, f),
            name = this.jetzt === 'name';
          f.textContent = '';
          f.className = 'feld' + (rot ? ' falsch' : '');
          f.setAttribute('aria-expanded', this.offen === i);
          // Erledigtes bleibt stehen. Zum genauen Intervall gehört die schon bestimmte Stufe, sie rückt neben die Größe
          var fest = this.fertige,
            stufe = fest.indexOf('stufe') >= 0 ? A.STUFEN[this.eingaben.stufe[i]] : '',
            da = fest.indexOf('name') >= 0 ? this.eingaben.name[i] : null;
          var leer = e === undefined || (name && !(e.art !== undefined || (e.st !== undefined && !stufe)));
          if (da) {
            zeile(da.art, 'fest');
            zeile(A.STUFEN[da.st], 'fest');
            sagt.push((LANG[da.art] || da.art) + ' ' + A.STUFEN[da.st]);
          }
          if (name) {
            if (leer) zeile('+', 'plus');
            else if (e.art !== undefined) zeile(e.art, 'neu');
            if (stufe) zeile(stufe, 'fest');
            else if (!leer) zeile(e.st === undefined ? '…' : A.STUFEN[e.st], 'neu');
            if (!leer && e.art === undefined) f.prepend(neu('span', { textContent: '…', className: 'neu' }));
            if (!leer)
              sagt.push((e.art ? LANG[e.art] || e.art : '') + ' ' + (e.st === undefined ? '' : A.STUFEN[e.st]));
          } else if (stufe && !da) zeile(stufe, 'fest');
          if (stufe) sagt.push(stufe);
          if (fest.indexOf('hts') >= 0) {
            zeile(hts(this.eingaben.hts[i]), 'fest');
            sagt.push(hts(this.eingaben.hts[i], true));
          }
          if (!name) {
            if (leer) zeile('+', 'plus');
            else {
              zeile(this.jetzt === 'hts' ? hts(e) : A.STUFEN[e], 'neu');
              sagt.push(this.jetzt === 'hts' ? hts(e, true) : A.STUFEN[e]);
            }
          }
          f.setAttribute(
            'aria-label',
            ['Intervall ' + (i + 1)].concat(sagt, leer ? 'noch offen' : [], rot ? 'stimmt noch nicht' : []).join(', '),
          );
          (this.strecken[i] || []).forEach(l => l.classList.toggle('offen', this.offen === i));
        });
        if (this.teile) {
          this.teile.textContent = '';
          this.aufgaben.forEach((a, i) => {
            var fertig = i < this.schritt || this.geschafft,
              li = neu(
                'li',
                { textContent: (fertig ? '✓ ' : i + 1 + '. ') + AUFGABEN[a].wort, className: fertig ? 'fertig' : '' },
                this.teile,
              );
            if (i === this.schritt && !fertig) li.setAttribute('aria-current', 'step');
          });
        }
      }
      get geschafft() {
        return !!this.fertig;
      }
      melde_() {
        this.dispatchEvent(
          new CustomEvent('qlef-bestimmt', {
            bubbles: true,
            composed: true,
            detail: {
              aufgabe: this.jetzt,
              eingaben: this.paare.map((p, i) => {
                var e = this.eingaben[this.jetzt][i];
                return e === undefined ? null : this.jetzt === 'name' ? Object.assign({}, e) : e;
              }),
            },
          }),
        );
      }
      // Wer etwas ändert, sieht erst nach dem nächsten Checken wieder, was stimmt
      setze(i, e) {
        this.eingaben[this.jetzt][i] = e;
        this.falsch.clear();
        this.fertig = false;
        this.melde('');
        this.male();
        this.melde_();
      }

      // ---------- Auswahl ----------
      oeffne(i) {
        if (this.offen < 0) document.addEventListener('click', this.daneben);
        this.offen = i;
        this.male();
        this.baueAuswahl(new Set());
        this.box.zeige(this.felder[i]);
        this.markiere();
      }
      schliesse(zurueck) {
        if (!(this.offen >= 0)) return;
        var f = this.felder[this.offen];
        this.offen = -1;
        this.box.weg();
        document.removeEventListener('click', this.daneben);
        this.male();
        this.markiere();
        if (zurueck && f) f.focus({ preventScroll: true });
      }
      // beruehrt: Was in dieser Auswahl schon gewählt wurde. Beim Namen schließt sie erst, wenn Größe und Stufe angetippt sind
      baueAuswahl(beruehrt) {
        var i = this.offen,
          a = this.jetzt,
          e = this.eingaben[a][i],
          q = this.auswahl,
          stufe = this.fertige.indexOf('stufe') >= 0 ? this.eingaben.stufe[i] : undefined,
          reihe = (werte, texte, spalten, an, tu) => {
            var w = neu('div', { className: 'wahl' }, q);
            w.style.setProperty('--spalten', spalten);
            werte.forEach((v, j) => {
              var b = neu('button', { type: 'button', textContent: texte[j] }, w);
              b.setAttribute('aria-pressed', an === v);
              b.addEventListener('click', () => tu(v));
            });
          },
          fertig = v => {
            this.setze(i, v);
            this.schliesse(true);
          };
        q.textContent = '';
        var frage = a === 'name' && stufe !== undefined ? 'Welche ' + A.STUFEN[stufe] + '?' : AUFGABEN[a].frage;
        neu('p', { textContent: frage }, q);
        q.setAttribute('aria-label', frage);
        if (a === 'hts') reihe([...Array(13).keys()], [...Array(13).keys()], 7, e, fertig);
        else if (a === 'stufe') reihe([...Array(8).keys()], A.STUFEN, 4, e, fertig);
        else {
          var teil = (was, v) => {
            var n = Object.assign({}, e);
            n[was] = v;
            if (stufe !== undefined) n.st = stufe;
            beruehrt.add(was);
            this.setze(i, n);
            if (stufe !== undefined || beruehrt.size > 1) return this.schliesse(true);
            this.baueAuswahl(beruehrt);
            [].find
              .call(q.querySelectorAll('[aria-pressed=true]'), b => b.textContent === (was === 'art' ? v : A.STUFEN[v]))
              .focus({ preventScroll: true });
          };
          reihe(GROESSEN, GROESSEN, 5, e && e.art, v => teil('art', v));
          if (stufe === undefined) reihe([...Array(8).keys()], A.STUFEN, 4, e && e.st, v => teil('st', v));
        }
        var weg = neu(
          'button',
          { type: 'button', className: 'weg', textContent: 'Eingabe löschen', disabled: e === undefined },
          q,
        );
        weg.addEventListener('click', () => fertig(undefined));
        this.box.lege();
      }
      // Solange ein Feld offen ist, zeigt die Klaviatur seine beiden Töne, ohne die Halbtonschritte zu nennen
      markiere() {
        var p = this.offen >= 0 && this.paare[this.offen];
        if (!p) return super.markiere();
        var farbe = 'var(--stimme-1)',
          T = [p.x, p.y];
        this.dispatchEvent(
          new CustomEvent('qlef-markiert', {
            bubbles: true,
            composed: true,
            detail: {
              umfang: this.toene.filter(x => x.m !== undefined).map(x => x.m),
              toene: T.filter((x, i) => !i || x.m !== T[0].m).map(x => ({ m: x.m, name: x.name, farben: [farbe] })),
              wege: [
                {
                  farbe: farbe,
                  strich: '',
                  zahlen: false,
                  nummern: false,
                  punkte: T.map((x, i) => ({ m: x.m, ort: i })),
                },
              ],
            },
          }),
        );
      }

      // ---------- Checken und Lösung ----------
      stimmt(i) {
        var p = this.paare[i],
          e = this.eingaben[this.jetzt][i];
        return this.jetzt === 'hts'
          ? e === p.h
          : this.jetzt === 'stufe'
            ? e === p.st
            : e.art === p.art && e.st === p.st;
      }
      checke() {
        if (!this.paare.length) return;
        this.schliesse();
        this.falsch.clear();
        var leer = 0,
          falsch = [];
        this.paare.forEach((p, i) => {
          if (!this.voll(this.eingaben[this.jetzt][i], this.jetzt)) leer++;
          else if (!this.stimmt(i)) falsch.push(i);
        });
        if (leer || falsch.length) {
          // Ohne fehler-markieren verrät Checken weder, wo etwas falsch ist, noch wie viel
          if (!this.hasAttribute('fehler-markieren')) {
            this.male();
            return this.melde('Noch nicht richtig.');
          }
          falsch.forEach(i => this.falsch.add(i));
          this.male();
          return this.melde(
            [
              falsch.length
                ? menge(falsch.length, 'Ein Intervall stimmt', 'Intervalle stimmen') + ' noch nicht, rot markiert.'
                : '',
              leer ? menge(leer, 'Ein Feld fehlt', 'Felder fehlen') + ' noch.' : '',
            ]
              .filter(Boolean)
              .join(' '),
          );
        }
        if (this.schritt < this.aufgaben.length - 1) {
          this.schritt++;
          this.male();
          this.melde('Alles richtig. Weiter mit: ' + AUFGABEN[this.jetzt].wort + '.');
          return this.melde_();
        }
        this.fertig = true;
        this.male();
        this.melde('Alles richtig.');
      }
      // Die Lösung nennt nur, was gefragt ist
      vorschlag() {
        var l = this.aufgaben,
          name = l.indexOf('name') >= 0;
        return this.paare
          .map(
            p =>
              p.x.name +
              ' – ' +
              p.y.name +
              ': ' +
              [
                name ? (LANG[p.art] || p.art) + ' ' + A.STUFEN[p.st] : l.indexOf('stufe') >= 0 ? A.STUFEN[p.st] : '',
                l.indexOf('hts') >= 0 ? hts(p.h) : '',
              ]
                .filter(Boolean)
                .join(', '),
          )
          .join(' / ');
      }
      get gesucht() {
        return { text: this.vorschlag(), art: 'vorschlag', titel: 'Lösung' };
      }
    },
    [
      [
        'aufgabe',
        'Was wird bestimmt?',
        [
          [null, 'das genaue Intervall'],
          ['stufe', 'nur die Stufe (grob)'],
          ['hts', 'nur Halbtonschritte'],
          ['stufe hts name', 'Stufe, Halbtonschritte, genaues Intervall nacheinander'],
        ],
      ],
      ['checken', 'Knopf „Checken“, meldet nur richtig oder falsch'],
      ['fehler-markieren', 'Checken markiert Fehler rot und sagt, was fehlt'],
    ],
  );
})();
