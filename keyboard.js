// Klaviatur, leuchtet mit, wenn irgendwo auf der Seite Noten klingen:
//   <qlef-klaviatur>   das schließende </qlef-klaviatur> darf fehlen
// Außerhalb einer Aufgabe gehört sie zur ganzen Seite, innerhalb nur zu dieser Aufgabe und steht über ihr.
// Attribute: umfang="C3 C5" (tiefste und höchste Taste, sonst F3 bis C6 und bei Bedarf weiter),
//   notenzeile="violine", "bass" oder "violine bass" (Noten unter den Tasten in diesen Schlüsseln, ohne Wert violine), beide jederzeit umschaltbar,
//   klebt (bleibt beim Scrollen oben, Tasten höchstens 980 px breit, änderbar mit --qlef-klaviatur-breite), fuer="id" (gehört nur zu diesem Beispiel),
//   --qlef-klaviatur-oben (CSS): Abstand für eine klebende Kopfzeile der Seite. Ihre eigene Höhe meldet eine klebende Klaviatur der Seite als --qlef-klaviatur-platz.
//
//   tastenlicht="unten" (klingende Tasten nur unten markieren, damit die Farbe der markierten Töne sichtbar bleibt).
// Eine Klaviatur in einer Aufgabe ordnet score.js zu: beispiele nennt dann die Notenbeispiele, die sie zeigt.
// Markiert sind die Töne des Beispiels in seiner Schreibweise, der erste Ton trägt einen Balken.
// Jede gespielte Taste meldet das Ereignis qlef-taste mit detail.m (MIDI-Nummer).
(function () {
  var HELL = ['C', '', 'D', '', 'E', 'F', '', 'G', '', 'A', '', 'H'],
    FREI = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'H'],
    NS = 'http://www.w3.org/2000/svg',
    STIL =
      QLEF.farben +
      ':host{display:block;background:var(--papier);color:var(--tinte);font-family:var(--qlef-schrift,system-ui,sans-serif);padding:8px 12px;user-select:none;-webkit-user-select:none}' +
      ':host([hidden]){display:none}:host([klebt]){position:sticky;top:var(--qlef-klaviatur-oben,0px);z-index:10}@media print{:host([klebt]){position:static}}:host([klebt]) :is(.tasten,.zeile){max-width:var(--qlef-klaviatur-breite,980px);margin-left:auto;margin-right:auto}' +
      // Die Klaviatur ist über Variablen gestaltbar, Beispiele in styles.css
      '.tasten{position:relative;height:var(--qlef-klaviatur-hoehe,98px);touch-action:none;background:var(--qlef-klaviatur-grund,none);border:var(--qlef-klaviatur-rahmen,0 solid);border-top:var(--qlef-klaviatur-leiste,var(--qlef-klaviatur-rahmen,0 solid));border-radius:var(--qlef-klaviatur-ecken,0)}' +
      'button{position:absolute;top:0;padding:0 0 7px;margin:0;border:var(--qlef-tasten-rand,1px solid #333);border-radius:var(--qlef-tasten-ecken,0 0 5px 5px);background-clip:padding-box!important;display:flex;align-items:flex-end;justify-content:center;font-family:var(--qlef-tasten-schrift,inherit);line-height:1;font-weight:700;font-size:14px;cursor:pointer;touch-action:none}' +
      '.w{height:100%;background:var(--qlef-weiss-glanz,linear-gradient(transparent,transparent)),var(--weiss);color:var(--qlef-weiss-schrift,#666);--schatten:var(--qlef-weiss-schatten,0 0 transparent)}.s{height:var(--qlef-schwarz-hoehe,60%);background:var(--qlef-schwarz-glanz,linear-gradient(transparent,transparent)),var(--schwarz);color:#fff;border:var(--qlef-schwarz-rand,var(--qlef-tasten-rand,1px solid #333));border-radius:var(--qlef-schwarz-ecken,var(--qlef-tasten-ecken,0 0 5px 5px));--schatten:var(--qlef-schwarz-schatten,0 0 transparent);z-index:1}' +
      '.w,.s{box-shadow:var(--schatten)}.w.mark{background:var(--qlef-weiss-glanz,linear-gradient(transparent,transparent)),var(--marke);color:#222}.s.mark{background:var(--qlef-schwarz-glanz,linear-gradient(transparent,transparent)),var(--marke-dunkel);color:#fff}' +
      '.w.benannt{color:#111}' +
      '.wege{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none}.wege line{stroke-width:3;stroke-linecap:round}.wege path{fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}.wege .rand{stroke:var(--papier);stroke-width:6}.wege circle{stroke:var(--papier);stroke-width:1.5}.wege .nummer{stroke:var(--papier);stroke-width:1}.wege .ton{stroke-width:2.5;paint-order:stroke}.wege .zahl{fill:var(--papier)}.wege text{fill:var(--tinte);font-weight:700;text-anchor:middle}.wege .hell{fill:var(--papier)}' +
      '.w.erster{box-shadow:inset 0 7px 0 #222,var(--schatten)}.s.erster{box-shadow:inset 0 7px 0 #fff,var(--schatten)}' +
      '.w.an{background:var(--qlef-weiss-glanz,linear-gradient(transparent,transparent)),var(--aktiv);color:var(--aktiv-schrift);--schatten:var(--qlef-gedrueckt,0 0 transparent)}.s.an{background:var(--qlef-schwarz-glanz,linear-gradient(transparent,transparent)),var(--aktiv);color:var(--aktiv-schrift);--schatten:var(--qlef-gedrueckt,0 0 transparent)}' +
      // tastenlicht="unten": nur ein Streifen am Tastenende, darüber bleibt die Farbe der Taste sichtbar
      'button{--streifen:29px}.w{--grund:var(--weiss)}.s{--grund:var(--schwarz)}.w.mark{--grund:var(--marke)}.s.mark{--grund:var(--marke-dunkel)}' +
      ':host([tastenlicht=unten]) .w.an{background:var(--qlef-weiss-glanz,linear-gradient(transparent,transparent)),linear-gradient(0deg,var(--aktiv) var(--streifen),transparent var(--streifen)),var(--grund);color:var(--aktiv-schrift)}:host([tastenlicht=unten]) .s.an{background:var(--qlef-schwarz-glanz,linear-gradient(transparent,transparent)),linear-gradient(0deg,var(--aktiv) var(--streifen),transparent var(--streifen)),var(--grund);color:var(--aktiv-schrift)}' +
      '.zeichen{position:absolute;top:64%;height:12%;z-index:2;pointer-events:none;overflow:visible}.zeichen path{fill:none;stroke:#14181f;stroke-width:3;stroke-linejoin:round;vector-effect:non-scaling-stroke}' +
      'button:focus-visible{outline:3px solid var(--akzent);outline-offset:-4px;z-index:2}' +
      '.zeile{height:84px;margin-top:8px}.zeile svg{display:block;width:100%;height:100%;overflow:visible}.zeile path{fill:currentColor;stroke:none}.zeile .linie{stroke:currentColor;stroke-width:1;fill:none}' +
      '.zeile.klavier{height:126px}' +
      '.zeile .an path{fill:var(--klang)}.zeile .an .linie{stroke:var(--klang)}' +
      '@media(max-width:760px){.tasten{height:var(--qlef-klaviatur-hoehe,78px)}button{font-size:10px!important;--streifen:22px}}';

  // Schlüssel, Notenkopf und Vorzeichen einmal von OSMD zeichnen lassen und die Umrisse übernehmen
  var glyphen = null;
  function holeGlyphen() {
    return (glyphen =
      glyphen ||
      QLEF.skript('lib/opensheetmusicdisplay.min.js').then(function () {
        var d = document.body.appendChild(document.createElement('div'));
        d.style.cssText = 'position:absolute;left:0;top:0;width:900px;visibility:hidden';
        d.setAttribute('aria-hidden', 'true');
        // ♮ braucht einen Ton, den die Vorzeichnung verändert (Fis), sonst zeichnet OSMD es nicht
        function note(l, v, z) {
          return (
            '<note><pitch><step>' +
            l +
            '</step><alter>' +
            v +
            '</alter><octave>4</octave></pitch><duration>1</duration><type>quarter</type><accidental>' +
            z +
            '</accidental></note>'
          );
        }
        var o = new opensheetmusicdisplay.OpenSheetMusicDisplay(d, {
          autoResize: false,
          backend: 'svg',
          drawTitle: false,
          drawPartNames: false,
        });
        return o
          .load(
            '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P"><part-name>P</part-name></score-part><score-part id="Q"><part-name>Q</part-name></score-part></part-list><part id="P"><measure number="1"><attributes><divisions>1</divisions><key><fifths>1</fifths></key><time><beats>3</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' +
              note('B', -1, 'flat') +
              note('F', 0, 'natural') +
              note('C', 1, 'sharp') +
              '</measure></part><part id="Q"><measure number="1"><attributes><divisions>1</divisions><clef><sign>F</sign><line>4</line></clef></attributes><note><rest measure="yes"/><duration>3</duration></note></measure></part></score-partwise>',
          )
          .then(function () {
            o.render();
            var g = {},
              linien = [].slice
                .call(d.querySelectorAll('.vf-stave path'))
                .map(function (p) {
                  return p.getBBox();
                })
                .filter(function (b) {
                  return b.width > 50 && b.height < 1;
                })
                .map(function (b) {
                  return b.y;
                })
                .sort(function (a, b) {
                  return a - b;
                })
                .slice(0, 10),
              A = (linien[4] - linien[0]) / 4;
            function nimm(p, n, y) {
              var b = p.getBBox();
              g[n] = { d: p.getAttribute('d'), x: b.x, y: y, b: b.width };
            }
            var S = d.querySelectorAll('.vf-clef');
            nimm(S[0].querySelector('path'), 'clef', linien[4]);
            nimm(S[1].querySelector('path'), 'bass', linien[9]);
            d.querySelectorAll('.vf-stavenote').forEach(function (n, i) {
              if (i > 2) return;
              var k = n.querySelector('.vf-notehead'),
                b = k.getBBox(),
                mitte = b.y + b.height / 2;
              if (!i) nimm(k, 'kopf', mitte);
              nimm(n.querySelector('.vf-modifiers path'), '♭♮♯'[i], mitte);
            });
            g.abstand = A;
            return g;
          })
          .finally(function () {
            d.remove();
          });
      }));
  }
  QLEF.glyphen = holeGlyphen; // auch für Aufgabentypen: Promise auf {clef,bass,kopf,♭,♮,♯,abstand}

  // Bis zur ersten Berührung zeigt die Klaviatur das oberste Beispiel, auch wenn andere später fertig werden
  var beruehrt = false;
  ['pointerdown', 'pointermove', 'keydown'].forEach(function (n) {
    document.addEventListener(
      n,
      function () {
        beruehrt = true;
      },
      { capture: true, once: true },
    );
  });

  customElements.define(
    'qlef-klaviatur',
    class extends HTMLElement {
      connectedCallback() {
        if (!this.shadowRoot) {
          this.marken = [];
          this.spielt = [];
          this.attachShadow({ mode: 'open' });
          this.messe();
          this.baue();
          new ResizeObserver(() => this.linien()).observe(this);
          new ResizeObserver(() => {
            this.male();
            if (this.hasAttribute('klebt') && this.isConnected)
              document.documentElement.style.setProperty('--qlef-klaviatur-platz', this.offsetHeight + 'px');
          }).observe(this);
        }
        // Erst wenn die Seite fertig gelesen ist, vorher steckt der Browser noch Neues hinein
        if (document.readyState === 'loading')
          document.addEventListener('DOMContentLoaded', () => QLEF.auspacken(this), { once: true });
        else QLEF.auspacken(this);
        // Woher ein Ereignis kommt, auch aus dem Inneren einer Aufgabe mit mehreren Fassungen
        var gilt = e => {
          var f = this.getAttribute('fuer'),
            q = e.composedPath()[0];
          return this.beispiele ? this.beispiele.indexOf(q) >= 0 : f ? e.target.id === f : !q.eigeneKlaviatur;
        };
        this.horch = {
          'qlef-klingt': e => {
            if (gilt(e)) this.zeig(e.detail.toene, e.detail.namen);
          },
          'qlef-markiert': e => {
            if (
              gilt(e) &&
              (beruehrt || !QLEF.erstes || this.beispiele || this.hasAttribute('fuer') || e.target === QLEF.erstes)
            )
              this.markiere(e.detail.toene, e.detail.zeichen, e.detail.wege, e.detail.umfang, e.detail.schritte);
          },
        };
        for (var n in this.horch) document.addEventListener(n, this.horch[n]);
      }
      disconnectedCallback() {
        for (var n in this.horch) document.removeEventListener(n, this.horch[n]);
      }
      static get observedAttributes() {
        return ['notenzeile', 'umfang'];
      }
      attributeChangedCallback(n) {
        if (!this.shadowRoot) return;
        var a = this.schluessel;
        this.notenzeile();
        if (n === 'umfang' || a !== this.schluessel) {
          this.messe();
          this.baue();
          this.markiere(this.marken, null, this.wege, null, this.schritte);
        }
      }
      // Tasten am Anfang. fest: umfang ist angegeben, dann wächst die Klaviatur nicht mit dem Stück.
      messe() {
        var u = this.getAttribute('umfang'),
          l = [];
        (u || '').replace(/([A-H])([♯#♭b]?)(\d)/g, (_, b, v, o) => {
          l.push(
            (+o + 1) * 12 + [0, 2, 4, 5, 7, 9, 10, 11]['CDEFGABH'.indexOf(b)] + (v ? (/[♯#]/.test(v) ? 1 : -1) : 0),
          );
        });
        if (b(l[0]) && b(l[1]) && l[1] > l[0]) {
          this.fest = true;
          this.von = HELL[l[0] % 12] ? l[0] : l[0] - 1;
          this.bis = HELL[l[1] % 12] ? l[1] : l[1] + 1;
          return;
        }
        function b(m) {
          return m >= 12 && m <= 120;
        }
        if (u !== null)
          console.warn('qlef-klaviatur: umfang="' + u + '" ist nicht lesbar, erwartet wird etwa umfang="C3 C5".');
        this.fest = false;
        var tief = this.getAttribute('notenzeile') === 'bass';
        this.von = tief ? 36 : 53;
        this.bis = tief ? 64 : 84;
      }
      // Notenzeile anlegen, umstellen oder wegnehmen
      notenzeile() {
        var w = this.shadowRoot,
          z = w.querySelector('.zeile');
        if (z) z.remove();
        if (!this.hasAttribute('notenzeile')) return;
        z = w.appendChild(document.createElement('div'));
        var l = this.getAttribute('notenzeile')
            .split(/[\s,]+/)
            .filter(Boolean),
          bass = l.indexOf('bass') >= 0;
        if (l.some(x => x !== 'bass' && x !== 'violine'))
          console.warn('qlef-klaviatur: notenzeile kennt nur violine, bass oder violine bass.');
        z.className = 'zeile' + (bass ? (l.indexOf('violine') >= 0 ? ' klavier' : ' bass') : '');
        z.setAttribute('aria-hidden', 'true');
        if (this.glyphen) this.male();
        else
          holeGlyphen().then(
            g => {
              this.glyphen = g;
              this.male();
            },
            e => console.error('Notenzeile:', e),
          );
      }
      baue() {
        var von = this.von,
          bis = this.bis,
          wurzel = this.shadowRoot,
          W = 0,
          w = 0,
          m,
          letzte = null;
        wurzel.innerHTML = '<style>' + STIL + '</style><div class="tasten" role="group" aria-label="Klaviatur"></div>';
        var feld = wurzel.querySelector('.tasten'),
          tasten = (this.tasten = {});
        for (m = von; m <= bis; m++) if (HELL[m % 12]) W++;
        for (m = von; m <= bis; m++) {
          var h = HELL[m % 12],
            b = document.createElement('button');
          b.type = 'button';
          b.className = h ? 'w' : 's';
          b.dataset.m = m;
          b.textContent = h;
          b.tabIndex = m === von ? 0 : -1;
          b.setAttribute('aria-label', (h || HELL[(m % 12) - 1] + ' erhöht') + ' ' + (Math.floor(m / 12) - 1));
          b.style.left = ((h ? w : w - 0.31) / W) * 100 + '%';
          b.style.width = (h ? 100 : 62) / W + '%';
          if (h) w++;
          tasten[m] = b;
          feld.appendChild(b);
        }
        this.notenzeile();
        var spiel = m => {
          this.zeig([m]);
          QLEF.klang.ton(m);
          this.dispatchEvent(new CustomEvent('qlef-taste', { bubbles: true, composed: true, detail: { m: m } }));
        };
        // Drücken und mit gehaltener Taste über die Klaviatur wischen
        var druck = e => {
          var t = wurzel.elementFromPoint(e.clientX, e.clientY);
          t = t && t.closest('button');
          if (t === letzte) return;
          letzte = t;
          if (t) spiel(+t.dataset.m);
          else this.zeig([]);
        };
        feld.addEventListener('pointerdown', e => {
          if (e.button) return;
          e.preventDefault();
          feld.setPointerCapture(e.pointerId);
          letzte = null;
          druck(e);
        });
        feld.addEventListener('pointermove', e => {
          if (feld.hasPointerCapture(e.pointerId)) druck(e);
        });
        ['pointerup', 'pointercancel'].forEach(n =>
          feld.addEventListener(n, () => {
            letzte = null;
            this.zeig([]);
          }),
        );
        feld.addEventListener('keydown', e => {
          var t = e.target.closest('button');
          if (!t) return;
          var m = +t.dataset.m,
            n = e.key === 'ArrowRight' ? m + 1 : e.key === 'ArrowLeft' ? m - 1 : 0;
          if (tasten[n]) {
            e.preventDefault();
            t.tabIndex = -1;
            tasten[n].tabIndex = 0;
            tasten[n].focus();
          } else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
            e.preventDefault();
            spiel(m);
          }
        });
        feld.addEventListener('keyup', () => this.zeig([]));
      }
      // Töne des Beispiels: Liste {m,name}, der erste zuerst. Reicht die Klaviatur nicht, wächst sie bis zum nächsten C, F oder H, E.
      // zeichen: Pfad zwischen den ersten beiden Tönen, 100 breit und 20 hoch (Tonschritte beim Eintragen)
      // wege: verfolgte Stimmen als Punkte und Linien, je Stimme {farbe,strich,linie,zahlen,schilder,nummern,punkte:[{m,ort}]}, ort 0 = Anfang, 1 = Ende des Stücks, ohne ort sitzt der Punkt dort, wo man die Taste anschlägt, linie = eigene Farbe der Linien, zahlen = HTS an den Linien, schilder = HTS als ovales Schild „3 HTS“, nummern = Punkte zählen die Töne durch (1. 2. 3.)
      // umfang: Tonhöhen, für die Platz sein muss, ohne sie zu markieren
      // schritte: Abstände von Taste zu Taste als Zeichen mit Kürzel, je Schritt {von,bis,text,farbe,zeichen,sprung}, zeichen = Pfad 100 breit und 20 hoch, sprung = gestrichelt
      markiere(l, zeichen, wege, umfang, schritte) {
        var von = this.von,
          bis = this.bis,
          platz = l.map(x => x.m).concat(umfang || []);
        if (!this.fest)
          platz.forEach(m => {
            while (m < von || 'CF'.indexOf(HELL[von % 12] || '-') < 0) von--;
            while (m > bis) bis += HELL[(bis + 1) % 12] ? 1 : 2;
          });
        else if (!this.gewarnt && platz.some(m => m < von || m > bis)) {
          this.gewarnt = true;
          console.warn(
            'qlef-klaviatur: umfang="' +
              this.getAttribute('umfang') +
              '" ist zu klein, manche Töne des Beispiels fehlen auf den Tasten.',
          );
        }
        if (von !== this.von || bis !== this.bis) {
          this.von = von;
          this.bis = bis;
          this.baue();
        }
        this.marken = l;
        for (var m in this.tasten) {
          this.tasten[m].classList.remove('mark', 'erster', 'benannt');
          this.tasten[m].textContent = HELL[m % 12];
        }
        l.forEach((x, i) => {
          var t = this.tasten[x.m];
          if (!t) return;
          t.textContent = x.name;
          if (wege) return t.classList.add('benannt');
          t.classList.add('mark');
          if (!i) t.classList.add('erster');
        });
        var feld = this.shadowRoot.querySelector('.tasten');
        feld.querySelectorAll('.zeichen').forEach(x => x.remove());
        this.wege = wege;
        this.schritte = schritte;
        this.linien();
        if (zeichen && !schritte && l[1] && this.tasten[l[0].m] && this.tasten[l[1].m]) {
          var mitte = l
              .slice(0, 2)
              .map(x => {
                var s = this.tasten[x.m].style;
                return parseFloat(s.left) + parseFloat(s.width) / 2;
              })
              .sort((a, b) => a - b),
            z = document.createElementNS(NS, 'svg');
          z.setAttribute('class', 'zeichen');
          z.setAttribute('viewBox', '0 0 100 20');
          z.setAttribute('preserveAspectRatio', 'none');
          z.style.left = mitte[0] + '%';
          z.style.width = mitte[1] - mitte[0] + '%';
          var p = z.appendChild(document.createElementNS(NS, 'path'));
          p.setAttribute('d', zeichen);
          feld.appendChild(z);
        }
        this.male();
      }
      // Linien neu zeichnen, auch bei geänderter Breite
      linien() {
        var feld = this.shadowRoot.querySelector('.tasten');
        feld.querySelectorAll('.wege').forEach(x => x.remove());
        if (!feld.clientWidth) return;
        if (this.wege) this.maleWege(feld, this.wege);
        if (this.schritte) this.maleSchritte(feld, this.schritte);
        if (this.zaehlung) this.maleZaehlung(feld, this.zaehlung);
      }
      flaeche(feld) {
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'wege');
        svg.setAttribute('aria-hidden', 'true');
        feld.appendChild(svg);
        return (t, o, text) => {
          var n = document.createElementNS(NS, t);
          for (var k in o) n.setAttribute(k, o[k]);
          if (text != null) n.textContent = text;
          svg.appendChild(n);
        };
      }
      mitte(m, B) {
        var s = this.tasten[m].style;
        return ((parseFloat(s.left) + parseFloat(s.width) / 2) / 100) * B;
      }
      // Stimmen als Wege: oben der erste Akkord, darunter die folgenden. So bleiben auch Hin- und Rückwege zu erkennen.
      maleWege(feld, wege) {
        var neu = this.flaeche(feld),
          B = feld.clientWidth,
          H = feld.clientHeight,
          lang = Math.max.apply(
            null,
            wege.map(w => w.punkte.length),
          ),
          R = lang > 6 ? 3.5 : B < 600 ? 4 : 5.5,
          N = B < 600 ? 7 : 8,
          schilder = this.marken
            .filter(x => this.tasten[x.m] && !HELL[x.m % 12])
            .map(x => ({ x: this.mitte(x.m, B), y: H * 0.6 - 13, b: B < 600 ? 12 : 18, h: 12 })); // zuerst nur die Namen der schwarzen Tasten, die frei bleiben sollen
        var orte = wege.map(w =>
          w.punkte
            .map((p, i) => ({
              nr: i + 1 + '.',
              m: p.m,
              x: this.mitte(p.m, B),
              y: p.ort === undefined ? H * (HELL[p.m % 12] ? 0.685 : 0.33) : ((8 + p.ort * 34) / 100) * H,
            }))
            .filter(p => this.tasten[p.m]),
        );
        wege.forEach((w, s) => {
          if (w.nummern) this.nummeriere(orte[s], w.farbe, schilder, N, H);
        });
        var linien = (w, o, rand) =>
          o
            .slice(1)
            .forEach((p, i) =>
              neu(
                'line',
                Object.assign(
                  { x1: o[i].x, y1: o[i].y, x2: p.x, y2: p.y },
                  rand
                    ? { 'class': 'rand' }
                    : {
                        style: 'stroke:' + (w.linie || w.farbe) + (w.linie ? ';stroke-width:2' : ''),
                        'stroke-dasharray': w.strich || 'none',
                      },
                ),
              ),
            );
        wege.forEach((w, s) => linien(w, orte[s], true));
        wege.forEach((w, s) => linien(w, orte[s]));
        wege.forEach((w, s) => {
          if (!w.nummern)
            orte[s].forEach(p =>
              neu('circle', { 'class': w.linie ? 'ton' : '', cx: p.x, cy: p.y, r: R, style: 'fill:' + w.farbe }),
            );
        });
        schilder
          .filter(q => q.reihen)
          .forEach(q => {
            neu('rect', {
              'class': 'nummer',
              x: q.x - q.b / 2,
              y: q.y - q.h / 2,
              width: q.b,
              height: q.h,
              rx: N,
              style: 'fill:' + q.farbe,
            });
            q.reihen.forEach((t, i) =>
              neu(
                'text',
                {
                  'class': 'hell',
                  x: q.x,
                  y: q.y + (i - (q.reihen.length - 1) / 2) * N * 1.4,
                  dy: '.35em',
                  style: 'font-size:' + N * 1.3 + 'px',
                },
                t,
              ),
            );
          });
        wege.forEach((w, s) => {
          if (w.schilder) this.beschildere(neu, orte[s], w.linie || w.farbe, B, H, R);
        });
        // Zahl der Halbtonschritte auf der Linie. Ist dort kein Platz, rückt sie daneben: nicht auf Punkte, andere Zahlen oder Namen schwarzer Tasten.
        var r = B < 600 ? 6.5 : 8,
          voll = [].concat.apply([], orte).map(p => ({ x: p.x, y: p.y, r: R + 1 }));
        this.marken.forEach(x => {
          if (this.tasten[x.m] && !HELL[x.m % 12]) voll.push({ x: this.mitte(x.m, B), y: H * 0.6 - 13, r: 8 });
        });
        wege.forEach((w, s) => {
          if (w.zahlen)
            orte[s].slice(1).forEach((p, i) => {
              var q = orte[s][i],
                dx = p.x - q.x,
                dy = p.y - q.y,
                l = Math.hypot(dx, dy) || 1,
                gut = null;
              [0, 1, -1, 1.5, -1.5, 2.1, -2.1].forEach(a =>
                [0.5, 0.38, 0.62, 0.25, 0.75].forEach(t => {
                  var x = q.x + dx * t - (dy / l) * a * (r + 3),
                    y = q.y + dy * t + (dx / l) * a * (r + 3),
                    k =
                      Math.abs(a) * 1.5 + Math.abs(t - 0.5) * 2 + Math.max(0, r + 1 - y, x - B + r + 1, r + 1 - x) * 9;
                  voll.forEach(v => {
                    k += Math.max(0, v.r + r + 0.5 - Math.hypot(v.x - x, v.y - y)) * 3;
                  });
                  if (!gut || k < gut.k) gut = { x: x, y: y, k: k };
                }),
              );
              voll.push({ x: gut.x, y: gut.y, r: r });
              neu('circle', { 'class': 'zahl', cx: gut.x, cy: gut.y, r: r, style: 'stroke:' + w.farbe });
              neu(
                'text',
                { x: gut.x, y: gut.y, dy: '.35em', style: 'font-size:' + r * 1.45 + 'px' },
                Math.abs(p.m - q.m),
              );
            });
        });
      }
      // „3 HTS“ als ovales Schild auf der Linie. Ist es dort zu eng, rückt es darüber oder darunter: nicht auf Punkte, andere Schilder oder Tonnamen.
      beschildere(neu, o, farbe, B, H, R) {
        var f = B < 600 ? 7.5 : 10.5,
          h = f * 1.45,
          voll = o.map(p => ({ x: p.x, y: p.y, b: 2 * R + 3, h: 2 * R + 3 }));
        this.marken.forEach(x => {
          if (this.tasten[x.m])
            voll.push({
              x: this.mitte(x.m, B),
              y: HELL[x.m % 12] ? H * 0.86 : H * 0.6 - 13,
              b: B < 600 ? 11 : 16,
              h: B < 600 ? 9 : 12,
            });
        });
        o.slice(1).forEach((p, i) => {
          var q = o[i],
            text = Math.abs(p.m - q.m) + ' HTS',
            b = text.length * f * 0.62 + f * 0.8,
            gut = null;
          [0, 0.5, -0.5, 1, -1, 1.4, -1.4, 1.8, -1.8, 2.3, -2.3, 2.8].forEach(a =>
            [0.5, 0.4, 0.6, 0.3, 0.7].forEach(t => {
              var x = Math.max(b / 2 + 1, Math.min(B - b / 2 - 1, q.x + (p.x - q.x) * t)),
                y = q.y + (p.y - q.y) * t - a * h,
                k = Math.abs(a) * 2 + Math.abs(t - 0.5) * 4 + Math.max(0, h / 2 + 1 - y, y + h / 2 - H) * 9;
              voll.forEach(v => {
                k +=
                  Math.max(0, Math.min((v.b + b) / 2 + 1 - Math.abs(v.x - x), (v.h + h) / 2 + 1 - Math.abs(v.y - y))) *
                  3;
              });
              if (!gut || k < gut.k) gut = { x: x, y: y, k: k };
            }),
          );
          voll.push({ x: gut.x, y: gut.y, b: b, h: h });
          neu('rect', {
            x: gut.x - b / 2,
            y: gut.y - h / 2,
            width: b,
            height: h,
            rx: h / 2,
            style: 'fill:var(--papier);stroke-width:1.2;stroke:' + farbe,
          });
          neu('text', { x: gut.x, y: gut.y, dy: '.35em', style: 'fill:' + farbe + ';font-size:' + f + 'px' }, text);
        });
      }
      // Nummern in den Punkten einer Stimme. Kommt sie auf dieselbe Taste zurück und ist darunter kein Platz, teilen sich die Töne einen Punkt: „2. 3.“, ab drei Nummern in mehreren Reihen.
      // Verschiebt die Punkte in o auf ihr Schild, damit die Linien dort ankommen, und weicht Schildern anderer Stimmen und Tastennamen aus, auf weißen Tasten auch weit nach unten.
      nummeriere(o, farbe, schilder, N, H) {
        var gruppen = [];
        o.forEach(p => {
          p.y = Math.max(N + 1, HELL[p.m % 12] ? p.y : Math.min(p.y, H * 0.6 - 20 - N)); // Namen der schwarzen Tasten bleiben frei
          var g = gruppen.filter(g => g.m === p.m && g.l.some(q => Math.abs(q.y - p.y) < 2 * N - 1))[0];
          if (g) g.l.push(p);
          else gruppen.push({ m: p.m, l: [p] });
        });
        gruppen.forEach(g => {
          var n = g.l.map(p => p.nr),
            reihen = [],
            gut = null;
          while (n.length) reihen.push(n.splice(0, 2).join(' '));
          var q = {
            farbe: farbe,
            reihen: reihen,
            b: Math.max(
              2 * N,
              Math.max.apply(
                null,
                reihen.map(t => t.length),
              ) *
                N *
                0.68 +
                N * 0.6,
            ),
            h: 2 * N + (reihen.length - 1) * N * 1.4,
          };
          var x = g.l[0].x,
            y = Math.max(q.h / 2 + 1, g.l.reduce((s, p) => s + p.y, 0) / g.l.length);
          [0, 0.5, -0.5, 1, -1, 1.5, -1.5].forEach(a =>
            (HELL[g.m % 12] ? [0, 0.5, -0.5, 1, 2, 3, 4] : [0, 0.5, -0.5, 1]).forEach(b => {
              var u = x + a * N,
                v = Math.max(q.h / 2 + 1, y + b * N),
                k = Math.abs(a) * 4 + Math.abs(b);
              schilder.forEach(s => {
                k +=
                  Math.max(0, Math.min((s.b + q.b) / 2 - Math.abs(s.x - u), (s.h + q.h) / 2 - Math.abs(s.y - v))) * 4;
              });
              if (!gut || k < gut.k) gut = { x: u, y: v, k: k };
            }),
          );
          q.x = gut.x;
          q.y = gut.y;
          schilder.push(q);
          g.l.forEach(p => {
            p.x = q.x;
            p.y = q.y;
          });
        });
      }
      // Abstände einer Tonleiter mit denselben Zeichen wie unter den Noten, das Kürzel sitzt oben in der Öffnung.
      // Was sich dort überschneidet (Sprünge, auf- und abwärts verschiedene Töne), rückt auf die weißen Tasten darunter.
      maleSchritte(feld, schritte) {
        var neu = this.flaeche(feld),
          B = feld.clientWidth,
          H = feld.clientHeight,
          schmal = B < 600,
          da = {},
          bahnen = [[], [], []],
          h = schmal ? 11 : 15,
          tief = schmal ? 7 : 12;
        var l = schritte
          .map(s => Object.assign({}, s, { a: Math.min(s.von, s.bis), b: Math.max(s.von, s.bis) }))
          .filter(s => {
            var k = s.a + '-' + s.b;
            return s.a < s.b && this.tasten[s.a] && this.tasten[s.b] && !da[k] && (da[k] = 1);
          });
        // Schritte zuerst, damit ein Sprung ihnen nicht den Platz oben nimmt
        l.sort((p, q) => !!p.sprung - !!q.sprung || p.a - q.a).forEach(s => {
          var n = s.sprung ? 1 : 0;
          while (n < 2 && bahnen[n].some(q => q.a < s.b && s.a < q.b)) n++;
          s.x0 = this.mitte(s.a, B) + 2.5;
          s.x1 = this.mitte(s.b, B) - 2.5;
          s.n = n;
          bahnen[n].push(s);
        });
        // Unterkante der Zeichen: oben über den Namen der schwarzen Tasten, unten über denen der weißen
        var Y = bahnen[2].length
            ? [H * 0.6 - (schmal ? 19 : 24), H * 0.6 + 2, H * 0.6 + (schmal ? 13 : 16)]
            : [H * 0.6 - (schmal ? 19 : 24), H * 0.6 + (schmal ? 11 : 15)],
          rechts = -99,
          oben = false;
        ['rand', ''].forEach(k =>
          l.forEach(s => {
            var t = s.n ? (schmal ? 6 : 9) : tief,
              o = s.sprung ? Y[s.n] - t : Y[s.n] - t * (s.zeichen.indexOf('H') > 0 ? 0.85 : 1);
            neu(
              'path',
              Object.assign(
                {
                  'class': k,
                  d: s.zeichen,
                  transform: 'translate(' + s.x0 + ' ' + o + ') scale(' + (s.x1 - s.x0) / 100 + ' ' + t / 20 + ')',
                },
                k
                  ? { style: 'stroke-width:' + (schmal ? 4.5 : 6) }
                  : {
                      style: 'stroke-width:' + (schmal ? 2 : 3) + ';stroke:' + s.farbe,
                      'stroke-dasharray': s.sprung ? '3 6' : 'none',
                    },
              ),
            );
          }),
        );
        l.forEach(s => {
          var x = (s.x0 + s.x1) / 2,
            b = h * 0.62 * s.text.length + (schmal ? 2 : 4),
            h1 = s.n ? Math.min(h, 13) : h,
            y = Y[s.n] - (s.n ? (schmal ? 3 : 4.5) : tief + h / 2 - (schmal ? 1 : 0));
          // Stößt ein Kürzel an das vorige, steht es eine Reihe höher
          if (!s.n) {
            oben = x - b / 2 < rechts + 1 && !oben;
            rechts = x + b / 2;
            if (oben) y = Math.max(h / 2 + 1, y - h - 1);
          }
          neu('rect', {
            x: x - b / 2,
            y: y - h1 / 2,
            width: b,
            height: h1,
            rx: h1 / 2,
            style: 'fill:var(--papier);stroke-width:1.5;stroke:' + s.farbe,
          });
          neu('text', { x: x, y: y, dy: '.35em', style: 'fill:' + s.farbe + ';font-size:' + h * 0.74 + 'px' }, s.text);
        });
      }
      // Halbtonschritte ab der Taste von zählen: Linie von Taste zu Taste, dazwischen je eine 1. gesamt = darunter die Summe vom ersten zum letzten Ton. null löscht.
      zaehle(z) {
        this.zaehlung = z;
        this.linien();
      }
      maleZaehlung(feld, z) {
        var neu = this.flaeche(feld),
          B = feld.clientWidth,
          H = feld.clientHeight,
          farbe = 'var(--hts)',
          schmal = B < 600,
          o = [],
          y = H * 0.34,
          i;
        for (i = 0; i <= z.zahl; i++) if (this.tasten[z.von + i]) o.push(this.mitte(z.von + i, B));
        if (!o.length) return;
        var ende = o[o.length - 1],
          strich = (a, b, y) =>
            ['rand', ''].forEach(k =>
              neu('line', { 'class': k, x1: a, y1: y, x2: b, y2: y, style: k ? '' : 'stroke:' + farbe }),
            ),
          schild = (x, y, b, h, text) => {
            neu('rect', { x: x - b / 2, y: y - h / 2, width: b, height: h, rx: h / 2, style: 'fill:' + farbe });
            neu('text', { x: x, y: y, dy: '.35em', 'class': 'hell', style: 'font-size:' + h * 0.72 + 'px' }, text);
          };
        strich(o[0], ende, y);
        o.forEach(x => neu('circle', { cx: x, cy: y, r: schmal ? 3 : 4.5, style: 'fill:' + farbe }));
        // Auf schmalen Klaviaturen abwechselnd über und unter der Linie, sonst stoßen die Zahlen zusammen
        o.slice(1).forEach((x, i) => {
          var mx = (x + o[i]) / 2,
            my = y + (schmal && i % 2 ? 1 : -1) * (schmal ? 10 : 14),
            r = schmal ? 6 : 7.5;
          neu('circle', { 'class': 'zahl', cx: mx, cy: my, r: r, style: 'stroke:' + farbe });
          neu('text', { x: mx, y: my, dy: '.35em', style: 'font-size:' + r * 1.45 + 'px' }, 1);
        });
        if (z.gesamt && o.length > 1) {
          y = H * (schmal ? 0.67 : 0.7);
          strich(o[0], ende, y);
          [o[0], ende].forEach(x => neu('circle', { cx: x, cy: y, r: schmal ? 3 : 4.5, style: 'fill:' + farbe }));
          schild((o[0] + ende) / 2, y, schmal ? 38 : 52, schmal ? 13 : 17, z.zahl + ' HTS');
        }
      }
      // namen[m]: Schreibweise der klingenden Töne, falls sie nicht markiert sind
      zeig(l, namen) {
        this.spielt = l;
        this.namen = namen || {};
        for (var m in this.tasten) this.tasten[m].classList.toggle('an', l.indexOf(+m) >= 0);
        this.male();
      }
      // Notenzeile: jede Note steht unter ihrer Taste. Frei gespielte schwarze Tasten stehen mit ♭.
      male() {
        var feld = this.shadowRoot.querySelector('.zeile'),
          G = this.glyphen;
        if (!feld || !G) return;
        var r = feld.getBoundingClientRect(),
          B = r.width,
          H = r.height,
          klavier = feld.classList.contains('klavier'),
          nurBass = feld.classList.contains('bass'),
          A = H / (klavier ? 18 : 10.5),
          k = A / G.abstand,
          unten = 6.9 * A;
        if (!B) return;
        function neu(t, o, in_) {
          var n = document.createElementNS(NS, t);
          for (var q in o) n.setAttribute(q, o[q]);
          return in_.appendChild(n);
        }
        feld.textContent = '';
        var svg = neu('svg', { viewBox: '0 0 ' + B + ' ' + H }, feld);
        // Höhe einer Stufe (E4 = 30). Ab C4 gilt der Violinschlüssel, darunter bei Klaviernoten der Bassschlüssel 4 Abstände tiefer (A3 = 26 ist seine oberste Linie)
        function hoch(s, bass) {
          return nurBass
            ? unten - ((s - 18) * A) / 2
            : bass
              ? unten + 4 * A - ((s - 26) * A) / 2
              : unten - ((s - 30) * A) / 2;
        }
        function linie(x0, x1, s, g, bass) {
          neu('path', { 'class': 'linie', d: 'M' + x0 + ' ' + hoch(s, bass) + 'H' + x1 }, g);
        }
        function zeichen(n, x, y, g) {
          var q = G[n];
          neu(
            'path',
            {
              d: q.d,
              transform: 'translate(' + x + ' ' + y + ') scale(' + k + ') translate(' + -q.x + ' ' + -q.y + ')',
            },
            g,
          );
          return q.b * k;
        }
        (nurBass ? [18, 20, 22, 24, 26] : [30, 32, 34, 36, 38]).forEach(function (s) {
          linie(0, B, s, svg);
        });
        zeichen(nurBass ? 'bass' : 'clef', 2, unten, svg);
        if (klavier) {
          [18, 20, 22, 24, 26].forEach(function (s) {
            linie(0, B, s, svg, true);
          });
          zeichen('bass', 2, hoch(18, true), svg);
          // Gemeinsamer Strich und Akkolade vor beiden Zeilen
          var o = unten - 4 * A,
            u = hoch(18, true),
            m = (o + u) / 2,
            h = (u - o) / 2;
          neu('path', { 'class': 'linie', d: 'M.5 ' + o + 'V' + u }, svg);
          neu(
            'path',
            {
              d:
                'M-2 ' +
                o +
                'C-10 ' +
                (o + h * 0.35) +
                ' -1 ' +
                (m - h * 0.3) +
                ' -9 ' +
                m +
                'C-1 ' +
                (m + h * 0.3) +
                ' -10 ' +
                (u - h * 0.35) +
                ' -2 ' +
                u +
                'C-6 ' +
                (u - h * 0.35) +
                ' 2 ' +
                (m + h * 0.3) +
                ' -9 ' +
                m +
                'C2 ' +
                (m - h * 0.3) +
                ' -6 ' +
                (o + h * 0.35) +
                ' -2 ' +
                o +
                'Z',
            },
            svg,
          );
        }
        var alle = this.marken
          .map(x => ({ m: x.m, n: x.name, farbe: x.farben && x.farben[0], farben: x.farben }))
          .concat(
            this.spielt
              .filter(m => !this.marken.some(x => x.m === m))
              .map(m => {
                var g = this.marken.filter(x => (x.m - m) % 12 === 0)[0];
                return { m: m, n: g ? g.name : this.namen[m] || FREI[m % 12] };
              }),
          );
        alle.forEach(x => {
          var t = this.tasten[x.m];
          if (!t) return;
          var z = x.n.slice(1),
            v = (z.match(/♯/g) || []).length - (z.match(/♭/g) || []).length,
            s = (Math.floor((x.m - v) / 12) - 1) * 7 + 'CDEFGAH'.indexOf(x.n[0] === 'B' ? 'H' : x.n[0]);
          // Zu tief oder zu hoch für die Notenzeilen: nicht zeichnen, die Taste leuchtet trotzdem
          if (s < (nurBass ? 14 : klavier ? 13 : 26) || s > (nurBass ? 31 : 43)) return;
          var q = t.getBoundingClientRect(),
            mx = q.left + q.width / 2 - r.left,
            bass = nurBass || (klavier && s < 28),
            y = hoch(s, bass),
            b = G.kopf.b * k,
            g = neu('g', { 'class': this.spielt.indexOf(x.m) >= 0 ? 'an' : '' }, svg),
            i;
          if (x.farbe) g.style.color = x.farbe;
          for (i = bass ? 16 : 28; i >= s; i -= 2) linie(mx - b, mx + b, i, g, bass);
          for (i = nurBass ? 28 : 40; i <= s; i += 2) linie(mx - b, mx + b, i, g);
          zeichen('kopf', mx - b / 2, y, g);
          // Ton in mehreren Stimmen: Kopf in beiden Farben
          if (x.farben && x.farben[1] && this.spielt.indexOf(x.m) < 0) {
            var id = 'teil' + x.m,
              v = neu('linearGradient', { id: id }, g),
              n = x.farben.length;
            x.farben.forEach((f, j) =>
              [j, j + 1].forEach(k => {
                neu('stop', { offset: k / n }, v).style.stopColor = f;
              }),
            );
            g.querySelector('path:not(.linie)').style.fill = 'url(#' + id + ')';
          }
          var vx = mx - b / 2 - 1;
          for (i = z.length - 1; i >= 0; i--) {
            vx -= G[z[i]].b * k;
            zeichen(z[i], vx, y, g);
          }
        });
      }
    },
  );
})();
