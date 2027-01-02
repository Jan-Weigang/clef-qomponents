// Aufgabentyp „Erkunden“: Intervall herleiten.
//   <qlef-intervall start="C4" ziel="A4" beispiele="F4 H4, C4 F♯4"></qlef-intervall>
//     Zwei Töne wählen, die Herleitung läuft animiert ab: erst Stammtöne in den Noten zählen (Spalte der Tabelle), dann HTS auf der Klaviatur (Zeile).
//     Bringt seine eigene Klaviatur mit. Von außen starten: element.leiteHer('F4','H4')
// Attribute in der README. Fehlt in der Werkstatt, weil es kein Stück zum Hinterlegen gibt. Gemeinsames mit <qlef-modi> in core/explore.js.
(function () {
  var HALB = QLEF.analyse.HALB,
    ton = QLEF.Erkunden.ton,
    lies = QLEF.Erkunden.lies;
  var el = (wo, tag, attribute, text) => QLEF.neuSvg(tag, attribute, wo, text);

  // Schreibweisen einer Taste mit höchstens einem Vorzeichen, die übliche zuerst (Stammton, dann ♭, dann ♯)
  function schreibweisen(m) {
    var a = [];
    [0, -1, 1].forEach(v => {
      var i = HALB.indexOf((((m - v) % 12) + 12) % 12);
      if (i >= 0) a.push(ton((Math.floor((m - v) / 12) - 1) * 7 + i, v));
    });
    return a;
  }

  var STUFEN = QLEF.analyse.STUFEN,
    groesse = QLEF.analyse.groesse,
    ROEM = ['I.', 'II.', 'III.', 'IV.', 'V.', 'VI.', 'VII.', 'VIII.'],
    LANG = { 'überm.': 'übermäßige', 'verm.': 'verminderte' },
    STUFE_MS = 620,
    HTS_MS = 430,
    PAUSE = 700,
    FLUG_MS = 950;
  function tabelle() {
    var z = '<tr><th scope="col">HTS</th>' + STUFEN.map(s => '<th scope="col">' + s + '</th>').join('') + '</tr>';
    for (var h = 12; h >= 0; h--)
      z +=
        '<tr><th scope="row">' +
        h +
        '</th>' +
        STUFEN.map((s, st) => {
          var g = groesse(st, h);
          return '<td' + (g && !LANG[g] ? ' class="haupt"' : '') + '>' + g + '</td>';
        }).join('') +
        '</tr>';
    return (
      '<table role="grid" aria-label="Intervalle nach Stammtönen und HTS">' +
      z +
      '<tr><th>HTS</th>' +
      ROEM.map(r => '<th>' + r + '</th>').join('') +
      '</tr></table><p class="kurz">HTS = Halbtonschritte, überm. = übermäßig, verm. = vermindert</p>'
    );
  }
  var STIL_INTERVALL =
    'p{margin:0}' +
    '.klavier,.erst,.dann,.ergebnis{border:2px solid transparent;border-radius:8px;transition:opacity .4s}.klavier{padding:4px 0}.klavier qlef-klaviatur{padding:4px 8px}' +
    '.zwei{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:12px 24px;align-items:start;margin-top:10px}.links{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}' +
    '.oben{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px}.tipp{display:flex;align-items:center;gap:8px}.tipp svg{flex:none;width:26px;height:26px;fill:none;stroke:var(--akzent);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.proben{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:15px}.proben:not(:has(button)){display:none}.proben button{font-weight:400;min-height:36px;padding:3px 12px;border:0;border-radius:99px;background:var(--grau-leicht)}.proben button:hover{background:color-mix(in srgb,var(--akzent) 22%,var(--papier))}' +
    'button:disabled{opacity:.4;cursor:default;filter:none}' +
    // Fahnen: Lage aus stelleFahnen(). Im Umschalter liegt das helle Feld unter den beiden Namen
    '.fahnen{position:relative;height:78px;margin:4px 8px -4px;user-select:none;-webkit-user-select:none}.fahnen>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;stroke:currentColor;stroke-width:2;pointer-events:none}.faden{stroke-width:1.5;stroke-dasharray:3 5;opacity:.55}' +
    '.fahne{position:absolute;top:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;box-sizing:border-box;width:90px;height:56px;padding:5px;border-radius:var(--qlef-knopf-ecken,8px);background:var(--marke);color:var(--marke-schrift);font-size:12px;line-height:1.2;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .15s}.fahne.offen{background:var(--papier);color:inherit;box-shadow:inset 0 0 0 2px var(--akzent)}' +
    '.fahne strong,.schalter span{font-size:19px;line-height:30px}.schalter{position:relative;display:flex;width:80px;height:30px;padding:0;border:0;border-radius:5px;font-weight:400;background:color-mix(in srgb,var(--marke-schrift) 17%,transparent);touch-action:pan-y;user-select:none;-webkit-user-select:none}.schalter[hidden],.fahne strong[hidden]{display:none}' +
    '.schalter span{position:relative;flex:1;opacity:.75}.schalter .gilt{font-weight:700;opacity:1}.schalter i{position:absolute;top:2px;bottom:2px;left:2px;width:38px;border-radius:4px;background:color-mix(in srgb,var(--weiss),white 70%);box-shadow:0 1px 2px rgba(0,0,0,.35);transform:translateX(calc(var(--weg)*38px));transition:transform .18s ease-out;cursor:grab}.schalter.zieht,.schalter.zieht i{cursor:grabbing}.schalter.zieht i{transition:none}' +
    '.klavier qlef-klaviatur{--hover-weiss:brightness(.9);--hover-schwarz:brightness(1.4)}.erst,.dann{padding:8px 12px;border-color:var(--grau-linie)}.erst{border-left:6px solid var(--stufe)}.dann{border-left:6px solid var(--hts)}.erst>p,.dann>p{display:flex;justify-content:space-between;gap:8px;min-height:1.45em}' +
    '.erst b,.erst output{color:var(--stufe)}.dann b,.dann output{color:var(--hts)}output{font-weight:700;white-space:nowrap}' +
    // Die Klaviatur darin erbt die Rollen von hier, colors.css erreicht sie im Shadow DOM nicht
    '.ruht{opacity:.35}.zaehlt.erst{border-color:var(--stufe);background:color-mix(in srgb,var(--stufe) 14%,transparent)}.zaehlt.klavier{--klang:var(--hts);--aktiv:var(--hts);--aktiv-schrift:var(--papier)}.zaehlt:is(.dann,.klavier){border-color:var(--hts);background:color-mix(in srgb,var(--hts) 12%,transparent)}' +
    QLEF.auswahl.stil +
    '.vf-modifiers{transition:opacity .4s}.stammtoene .vf-modifiers{opacity:0}.zwischen{opacity:.55}.versteckt{opacity:0}.unter{display:block}.unter text{fill:var(--stufe);font-weight:700;font-size:16px;text-anchor:middle}' +
    '.ergebnis{display:flex;align-items:flex-start;gap:14px;padding:10px 12px;border-color:var(--grau-linie);min-height:4.4em}.ergebnis.fertig{border-color:currentColor}.frage{cursor:help;text-decoration:underline dotted;text-decoration-thickness:2px;text-underline-offset:4px}.frage:focus-visible{outline:3px solid var(--akzent);outline-offset:2px}.erklaerung{max-width:330px}.erklaerung b{display:block}.ergebnis p,.flug{font-weight:800;font-size:26px;line-height:1.25}.ergebnis p{display:flex;flex-wrap:wrap;gap:4px 10px}' +
    '.ergebnis span{min-width:3.2em;min-height:1.3em;border-bottom:2px dashed rgba(128,128,128,.6);color:transparent}.ergebnis span:not(:empty){min-width:0}.ergebnis>div{flex:1;min-width:0}.ergebnis .da{border-color:transparent}.ergebnis .art.da,.flug.art{color:var(--hts)}.ergebnis .name.da,.flug.name{color:var(--stufe)}' +
    '.flug{position:fixed;z-index:30;pointer-events:none;white-space:nowrap;text-shadow:0 0 8px var(--papier),0 0 3px var(--papier)}' +
    'table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;line-height:1.25;text-align:center}th,td{padding:3px 1px;border:1px solid var(--grau-linie);transition:background .25s}tr:first-child th,tr:last-child th{font-size:12px}th:first-child{width:8%}' +
    'td{font-style:italic;opacity:.75}td.haupt{background:var(--grau-leicht);font-style:normal;font-weight:700;opacity:1}.spalte{background:color-mix(in srgb,var(--stufe) 28%,transparent)!important}.reihe{background:color-mix(in srgb,var(--hts) 20%,transparent)!important}' +
    'th.spalte{background:var(--qlef-stufe-flaeche,var(--stufe))!important;color:var(--qlef-stufe-schrift,var(--papier))}th.reihe{background:var(--hts)!important;color:var(--papier)}td.treffer{background:var(--hts)!important;color:var(--papier);font-style:normal;font-weight:700;opacity:1}' +
    '.kurz{font-size:14px;margin-top:6px}table{-webkit-tap-highlight-color:transparent}.offen td{cursor:pointer}@media(hover:hover){.offen td:hover{box-shadow:inset 0 0 0 2px var(--akzent)}}td:focus-visible{outline:3px solid var(--akzent);outline-offset:-2px}@media(max-width:760px){.zwei{grid-template-columns:minmax(0,1fr)}table{font-size:12px}tr:first-child th,tr:last-child th{font-size:9.5px}}@media(max-width:480px){table{font-size:10px}tr:first-child th,tr:last-child th{font-size:8px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}';
  var HAND =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 14V6.500a1.500 1.500 0 0 1 3 0V12l4.700 1a2 2 0 0 1 1.500 2.300L18 19a3 3 0 0 1-3 2.500h-2.500a4 4 0 0 1-3.100-1.500L5.800 15.600a1.400 1.400 0 0 1 2-1.900zM6.800 8.800a5 5 0 1 1 8.400 0"/></svg>';
  var nummer = 0;

  customElements.define(
    'qlef-intervall',
    class extends QLEF.Erkunden {
      aufbau() {
        if (!this.id) this.id = 'qlef-intervall-' + ++nummer; // damit die eigene Klaviatur nur auf diesen Baustein hört
        var w = this.shadowRoot,
          kasten = document.createElement('div');
        kasten.innerHTML =
          '<style>' +
          STIL_INTERVALL +
          '</style><div class="oben"><p class="tipp">' +
          HAND +
          '<span></span></p><div class="proben">Beispiele:</div></div>' +
          '<div class="fahnen"><svg aria-hidden="true"><line class="faden"/><line/><line/></svg>' +
          ['Start', 'Ziel']
            .map(
              t =>
                '<div class="fahne">' +
                t +
                '<strong></strong><button type="button" class="schalter"><i></i><span></span><span></span></button></div>',
            )
            .join('') +
          '</div><div class="klavier"></div><div class="zwei"><div class="links">' +
          '<div class="erst"><p><span><b>Erst</b> Stammtöne <b>in den Noten</b></span><output></output></p></div>' +
          '<div class="dann"><p><span><b>Dann</b> HTS <b>auf der Klaviatur</b></span><output></output></p></div>' +
          '<div class="ergebnis"><div><p><span class="art"></span> <span class="name"></span></p><small role="status"></small></div></div></div><div class="tafel">' +
          tabelle() +
          '</div></div>';
        w.insertBefore(kasten, this.kopf);
        var $ = (this.$ = q => kasten.querySelector(q));
        $('.erst').append(this.kopf, this.feld);
        this.k = document.createElement('qlef-klaviatur');
        this.k.setAttribute('zu-id', this.id);
        $('.klavier').appendChild(this.k);
        this.los = QLEF.knoepfe.rund('vor', 'Herleiten', () =>
          this.spieler.laeuft ? this.stoppe() : this.herleiten(),
        );
        $('.ergebnis').append(this.los);
        this.erklaere();
        (this.getAttribute('beispiele') || '').split(',').forEach(b => {
          var p = b.trim().split(/\s+/),
            t = p.map(lies);
          if (t.length === 2 && t[0] && t[1])
            $('.proben').append(this.knopf(t[0].n + ' – ' + t[1].n, () => this.leiteHer(p[0], p[1])));
          else if (b.trim()) this.unklar = '„' + b.trim() + '“ bei beispiele sind keine zwei Töne, zum Beispiel F4 H4.';
        });
        this.zeilen = [].slice.call($('table').rows);
        this.ratbar($('table'));
        this.T = [
          this.tonAus('start', 'C4'),
          this.hasAttribute('start') && !this.hasAttribute('ziel') ? null : this.tonAus('ziel', 'A4'),
        ];
        this.dran = this.T[1] ? 0 : 1;
        this.lage = this.rechne();
        this.leer();
        // Nur die zuerst gedrückte Taste wählt einen Ton, Wischen spielt nur
        var frei = false;
        ['pointerdown', 'keydown'].forEach(n =>
          this.k.addEventListener(
            n,
            () => {
              frei = true;
            },
            true,
          ),
        );
        this.k.addEventListener('qlef-key', e => {
          if (frei) {
            frei = false;
            this.waehle(schreibweisen(e.detail.midi)[0]);
          }
        });
        this.fahnen = [].slice.call(kasten.querySelectorAll('.fahne'));
        this.fahnen.forEach((f, i) => this.schiebbar(f.querySelector('.schalter'), i));
        new ResizeObserver(() => this.stelleFahnen()).observe($('.fahnen'));
      }
      // Umschalter zwischen zwei Schreibweisen: das helle Feld hinüberschieben oder einfach antippen
      schiebbar(s, i) {
        var feld = s.querySelector('i'),
          ab = null, // Zeiger am Anfang, solange gedrückt ist
          weg = 0,
          gezogen = false;
        var seite = () => +s.style.getPropertyValue('--weg');
        var tausche = () => {
          this.T[i] = this.andere(this.T[i]);
          this.zeig();
        };
        s.addEventListener('pointerdown', e => {
          if (e.button) return;
          ab = e.clientX;
          gezogen = false;
          s.setPointerCapture(e.pointerId);
        });
        s.addEventListener('pointermove', e => {
          if (ab === null || (!gezogen && Math.abs(e.clientX - ab) < 4)) return;
          gezogen = true;
          s.classList.add('zieht');
          weg = Math.max(0, Math.min(1, seite() + (e.clientX - ab) / feld.offsetWidth));
          feld.style.setProperty('--weg', weg);
        });
        ['pointerup', 'pointercancel'].forEach(n =>
          s.addEventListener(n, () => {
            if (ab === null) return;
            ab = null;
            s.classList.remove('zieht');
            feld.style.removeProperty('--weg');
            if (n === 'pointerup' && gezogen && Math.round(weg) !== seite()) tausche();
          }),
        );
        // Nach dem Ziehen schickt der Browser noch einen Klick, der zählt nicht
        s.addEventListener('click', e => {
          if (!gezogen || !e.detail) tausche();
          gezogen = false;
        });
      }
      // Die Klaviatur gehört hier zum Baustein. Eine hineingeschriebene legt nur deren Einstellungen fest.
      ordneKlaviaturen() {
        var k = this.geschriebene[0];
        if (k) [].forEach.call(k.attributes, a => this.k.setAttribute(a.name, a.value));
        if (this.eigeneKlaviatur) {
          this.klaviaturen = [this.k];
          this.k.beispiele = [this];
        }
      }
      andere(t) {
        return t && schreibweisen(t.m).filter(x => x.n !== t.n)[0];
      }
      waehle(t) {
        if (this.dran) this.T[1] = t;
        else this.T = [t, null];
        this.dran = 1 - this.dran;
        this.zeig();
      }
      get zustand() {
        return this.T.map(t => (t ? t.n + t.s : '')).join();
      }
      vorschlag() {
        var l = this.lage;
        return l && l.art
          ? l.u.n +
              ' – ' +
              l.o.n +
              ': ' +
              (l.wohl ? l.wohl.name : LANG[l.art] || l.art) +
              ' ' +
              STUFEN[l.st] +
              ' (' +
              ROEM[l.st] +
              ' Stammton, ' +
              l.h +
              ' HTS)'
          : '';
      }
      // Unterer und oberer Ton, Stufen und HTS; art fehlt, wenn das Intervall nicht in der Tabelle steht
      rechne() {
        if (!this.T[1]) return null;
        var p = this.T.slice().sort((a, b) => a.s - b.s || a.m - b.m),
          st = p[1].s - p[0].s,
          h = p[1].m - p[0].m;
        // Steht es nicht in der Tabelle, endet die Herleitung auf einem leeren Feld. wohl sagt, wie es dann heißt
        var da = st < 8 && h >= 0 && h < 13,
          wohl = da && QLEF.analyse.mehrfach(st, h);
        return { u: p[0], o: p[1], st: st, h: h, art: da ? groesse(st, h) || (wohl ? '???' : '') : '', wohl: wohl };
      }
      leer() {
        this.z = { stufe: -1, hts: -1, ort: null, name: false, art: false, treffer: false, fertig: false };
      }
      zeig() {
        this.stoppe();
        this.lage = this.rechne();
        this.leer();
        var l = this.lage,
          t = [this.T[0]];
        if (l) {
          t = [l.u];
          if (l.art) for (var s = l.u.s + 1; s < l.o.s; s++) t.push(ton(s, 0));
          t.push(l.o);
        }
        return this.setzeNoten(t);
      }
      gezeichnet() {
        this.alle = this.toene;
        var u = this.unterzeile(26);
        this.ziffern =
          this.lage && this.lage.art
            ? u.xs.map((x, i) => el(u.svg, 'text', { x: x, y: 18 }, ROEM[this.lage.st ? i : 0]))
            : [];
        this.k.markiere({ notes: this.marken() });
        this.male();
      }
      marken() {
        return this.T.filter(Boolean).map(t => ({ midi: t.m, name: t.n }));
      }
      markiere() {
        QLEF.sende(this, 'qlef-highlight', { notes: this.marken() });
        this.zahlen();
      }
      // Alles Sichtbare aus dem Stand this.z, damit es auch nach dem Neuzeichnen stimmt
      male() {
        var z = this.z,
          l = this.lage,
          $ = this.$,
          N = this.alle || [],
          art = l && l.art;
        this.beschrifte();
        this.los.disabled = !art;
        $('table').classList.toggle('offen', !!art && !z.fertig);
        if (this.spieler.laeuft) this.los.zeige('halt', 'Stopp');
        else if (z.fertig) this.los.zeige('anfang', 'Noch einmal herleiten');
        else this.los.zeige('vor', 'Herleiten');
        // Solange Stammtöne gezählt werden, fehlen auch in den Noten die Vorzeichen
        $('.erst').classList.toggle('stammtoene', z.ort === 'noten');
        // Zwischentöne erscheinen erst beim Zählen, vorher lassen sie sich auch nicht antippen
        var da = i => !i || i === N.length - 1 || i <= z.stufe;
        this.toene = N.filter((x, i) => da(i));
        N.forEach((x, i) => {
          x.el.classList.toggle('versteckt', !da(i));
          x.el.classList.toggle('zwischen', i > 0 && i < N.length - 1 && da(i) && z.stufe !== i);
          x.kopf.classList.toggle('klingt', z.ort === 'noten' && i === z.stufe);
        });
        this.ziffern.forEach((t, i) => t.classList.toggle('versteckt', i > z.stufe && !z.name));
        [
          ['.erst', 'noten'],
          ['.dann', 'tasten'],
          ['.klavier', 'tasten'],
        ].forEach(q => {
          $(q[0]).classList.toggle('zaehlt', z.ort === q[1]);
          $(q[0]).classList.toggle('ruht', !!z.ort && z.ort !== q[1]);
        });
        this.zeilen.forEach((r, j) =>
          [].forEach.call(r.cells, (c, i) => {
            var sp = z.stufe >= 0 && i === z.stufe + 1,
              re = z.hts >= 0 && j === 13 - z.hts;
            c.classList.toggle('spalte', sp);
            c.classList.toggle('reihe', re);
            c.classList.toggle('treffer', z.treffer && sp && re);
            if (j && j < 14 && i && !groesse(i - 1, 13 - j)) {
              var offen = z.treffer && sp && re;
              c.textContent = offen ? l.art : '';
              this.fraglich(c, offen);
            }
          }),
        );
        $('.erst output').textContent = z.stufe < 0 ? '' : z.name ? STUFEN[l.st] : ROEM[z.stufe];
        $('.dann output').textContent = z.hts < 0 ? '' : z.hts + ' HTS';
        // Beide Wörter stehen schon unsichtbar an ihrem Platz, damit beim Ankommen nichts springt
        var laeuft = this.spieler.laeuft || z.fertig;
        $('.art').textContent = laeuft ? LANG[l.art] || l.art : '';
        $('.name').textContent = laeuft ? STUFEN[l.st] : '';
        $('.art').classList.toggle('da', z.art);
        this.fraglich($('.art'), z.art && !!l.wohl);
        if (!z.treffer) this.hinweis.weg();
        $('.name').classList.toggle('da', z.name && z.flug !== 'name');
        $('.ergebnis').classList.toggle('fertig', z.fertig);
        ['art', 'name'].forEach(n => $('.' + n).setAttribute('aria-hidden', !$('.' + n).classList.contains('da')));
        $('small').textContent =
          l && !art
            ? l.h > 12 || l.st > 7
              ? 'Das ist mehr als eine Oktave. Wähle einen näheren Zielton.'
              : 'So geschrieben klingt ' + l.o.n + ' tiefer als ' + l.u.n + '. Schreibe einen der Töne anders.'
            : !z.fertig
              ? art && !this.spieler.laeuft
                ? 'Oder tippe das Feld in der Tabelle an.'
                : ''
              : l.wohl
                ? 'Tippe auf ??? für die Erklärung.'
                : l.h === 6
                  ? 'auch Tritonus genannt'
                  : '';
        this.zahlen();
      }
      // Namen auf den Fahnen. Gibt es zwei Schreibweisen, stehen beide im Umschalter, der tiefere Stammton links
      beschrifte() {
        this.$('.tipp span').textContent = this.T[1]
          ? 'Tippe zwei Tasten an: erst Start, dann Ziel.'
          : 'Tippe jetzt die Taste für das Ziel an.';
        this.fahnen.forEach((f, i) => {
          var t = this.T[i],
            a = this.andere(t),
            s = f.querySelector('.schalter'),
            fest = f.querySelector('strong');
          f.classList.toggle('offen', !t);
          fest.hidden = !!a;
          s.hidden = !a;
          fest.textContent = t ? t.n : '?';
          if (!a) return;
          var paar = [t, a].sort((x, y) => x.s - y.s);
          s.style.setProperty('--weg', paar.indexOf(t));
          s.querySelectorAll('span').forEach((x, j) => {
            x.textContent = paar[j].n;
            x.classList.toggle('gilt', paar[j] === t);
          });
          s.title = 'Als ' + a.n + ' schreiben';
          s.setAttribute('aria-label', (i ? 'Ziel ' : 'Start ') + t.n + ', als ' + a.n + ' schreiben');
        });
        this.stelleFahnen();
      }
      // Jede Fahne steht über ihrer Taste. Liegen die Tasten eng, rücken die Fahnen auseinander und die Striche laufen schräg.
      stelleFahnen() {
        var ort = this.$('.fahnen'),
          r = ort.getBoundingClientRect(),
          B = this.fahnen[0].offsetWidth,
          H = this.fahnen[0].offsetHeight,
          L = 10, // Lücke zwischen den Fahnen
          linien = ort.querySelectorAll('line');
        if (!r.width) return;
        var x = this.T.map(t => {
          var k = t && this.k.tasten && this.k.tasten[t.m],
            q = k && k.getBoundingClientRect();
          return q ? q.left + q.width / 2 - r.left : null;
        });
        if (x[0] === null) return;
        // Das offene Ziel wartet neben dem Start
        var mitte = x[1] !== null ? x : [x[0], x[0] + (x[0] + 2 * B + 40 > r.width ? -1 : 1) * (B + 40)],
          li = mitte[1] < mitte[0] ? 1 : 0,
          re = 1 - li,
          p = mitte.map(m => m - B / 2),
          eng = Math.max(0, p[li] + B + L - p[re]) / 2;
        p[li] = Math.max(0, Math.min(r.width - 2 * B - L, p[li] - eng));
        p[re] = Math.min(r.width - B, Math.max(p[li] + B + L, p[re] + eng));
        var linie = (l, a) => ['x1', 'y1', 'x2', 'y2'].forEach((n, i) => l.setAttribute(n, a[i]));
        this.fahnen.forEach((f, i) => {
          f.style.left = p[i] + 'px';
          linien[i + 1].style.display = x[i] === null ? 'none' : '';
          if (x[i] !== null)
            linie(linien[i + 1], [Math.max(p[i] + 6, Math.min(p[i] + B - 6, x[i])), H - 1, x[i], r.height + 4]);
        });
        linie(linien[0], [p[li] + B, H / 2, p[re], H / 2]);
      }
      // Statt herzuleiten das Feld direkt wählen: Das richtige zeigt die Lösung, ein falsches blinkt rot. Mit der Tastatur: Pfeile und Enter
      ratbar(tafel) {
        var feld = (j, i) => j > 0 && j < 14 && i > 0 && this.zeilen[j] && this.zeilen[j].cells[i],
          wahl = e => e.target.closest('td'),
          rate = c => {
            var l = this.lage;
            if (!l || !l.art || this.z.fertig) return;
            if (c === feld(13 - l.h, l.st + 1)) this.loese();
            else this.blinke(c);
          };
        feld(13, 1).tabIndex = 0;
        tafel.addEventListener('click', e => wahl(e) && rate(wahl(e)));
        tafel.addEventListener('keydown', e => {
          var c = wahl(e),
            weg = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
          if (!c) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            rate(c);
          }
          var neu = weg && feld(c.parentNode.rowIndex + weg[0], c.cellIndex + weg[1]);
          if (weg) e.preventDefault();
          if (!neu) return;
          c.tabIndex = -1;
          neu.tabIndex = 0;
          neu.focus();
        });
      }
      blinke(c) {
        var rot = { boxShadow: 'inset 0 0 0 99px var(--falsch)', color: 'var(--papier)', opacity: 1 },
          normal = { boxShadow: 'inset 0 0 0 99px transparent' };
        c.getAnimations().forEach(a => a.id === 'falsch' && a.cancel());
        c.animate(QLEF.ruhig() ? [rot, rot] : [rot, { ...rot, offset: 0.3 }, normal, { ...rot, offset: 0.7 }, normal], {
          id: 'falsch',
          duration: 800,
        });
      }
      // Alles auf einmal zeigen, was die Herleitung nacheinander zeigt, dazu klingen beide Töne
      async loese() {
        var l = this.lage;
        this.beginne();
        this.z = { stufe: l.st, hts: l.h, ort: null, name: true, art: true, treffer: true, fertig: true };
        this.male();
        await this.zusammen(l);
      }
      async zusammen(l) {
        this.tasten([l.u.m, l.o.m]);
        this.instrumente.ton([l.u.m, l.o.m], 1500);
        await this.warte(1500);
        this.stoppe();
      }
      // „???“ in Tabelle und Ergebnis erklärt sich beim Darüberfahren, Antippen oder mit Enter
      fraglich(x, an) {
        x.classList.toggle('frage', an);
        if (an) {
          x.setAttribute('aria-label', 'Unbekannte Größe, Erklärung zeigen');
        } else x.removeAttribute('aria-label');
        if (x.matches('td')) return; // Felder der Tabelle erreicht man schon mit den Pfeiltasten
        if (an) {
          x.tabIndex = 0;
          x.setAttribute('role', 'button');
        } else ['tabindex', 'role'].forEach(n => x.removeAttribute(n));
      }
      erklaere() {
        var w = this.shadowRoot,
          p = document.createElement('div'),
          frage = e => e.target.closest && e.target.closest('.frage'),
          fest = false; // angetippt: bleibt offen, bis man woanders hintippt
        p.innerHTML = '<div class="erklaerung" role="status"></div>';
        w.append(p);
        this.hinweis = QLEF.auswahl(p);
        var zeige = x => {
          var l = this.lage,
            g = l.wohl,
            n = Math.abs(l.h - g.h),
            b = document.createElement('b');
          b.textContent = 'Wohl eine ' + g.name + ' ' + STUFEN[l.st];
          p.firstChild.replaceChildren(
            b,
            'Bei der ' +
              STUFEN[l.st] +
              ' ist das nächste beschriftete Feld „' +
              g.nah +
              '“ mit ' +
              g.h +
              ' HTS. ' +
              'Hier ' +
              (n > 1 ? 'sind' : 'ist') +
              ' es ' +
              n +
              ' HTS ' +
              (l.h < g.h ? 'weniger' : 'mehr') +
              ', also ' +
              g.name.replace(/e$/, '') +
              '.',
          );
          this.hinweis.zeige(x);
        };
        var weg = () => {
          fest = false;
          this.hinweis.weg();
        };
        w.addEventListener('pointerover', e => {
          if (e.pointerType === 'mouse' && frage(e)) zeige(frage(e));
        });
        w.addEventListener('pointerout', e => {
          if (e.pointerType === 'mouse' && frage(e) && !fest) weg();
        });
        w.addEventListener('click', e => {
          if (!frage(e)) return;
          fest = true;
          zeige(frage(e));
        });
        w.addEventListener('keydown', e => {
          if (e.key === 'Escape') weg();
          if (!frage(e) || (e.key !== 'Enter' && e.key !== ' ')) return;
          e.preventDefault();
          fest = true;
          zeige(frage(e));
        });
        document.addEventListener('pointerdown', e => {
          if (!e.composedPath().some(x => x === p || (x.classList && x.classList.contains('frage')))) weg();
        });
      }
      // Gezählte HTS auf der Klaviatur, vom unteren Ton an
      zahlen() {
        var z = this.z,
          l = this.lage;
        if (this.k.zaehle) this.k.zaehle(l && z.hts >= 0 ? { von: l.u.m, zahl: z.hts, gesamt: z.treffer } : null);
      }
      // Endet nie, wenn inzwischen angehalten wurde
      warte(ms) {
        return new Promise(ja => {
          this.wecker = setTimeout(ja, ms);
        });
      }
      tasten(l) {
        QLEF.sende(this, 'qlef-sound', { notes: l });
      }
      // Ablauf beginnen: stoppe() beendet ihn, ebenso ein anderes Beispiel, das zu spielen anfängt. ende() räumt auf.
      beginne(ende) {
        QLEF.klang.stopp();
        this.stoppe();
        var andere = e => {
          if (e.target !== this && e.target.spieler && e.target.spieler.laeuft && e.detail.notes.length) this.stoppe();
        };
        document.addEventListener('qlef-sound', andere);
        this.spieler.beginne(() => {
          clearTimeout(this.wecker);
          document.removeEventListener('qlef-sound', andere);
          this.shadowRoot.querySelectorAll('.flug').forEach(f => f.remove());
          this.tasten([]);
          if (ende) ende();
          this.male();
        });
      }
      leiteHer(von, bis) {
        var t = [lies(von), lies(bis)];
        if (!t[0] || !t[1]) return this.melde('„' + von + ' ' + bis + '“ sind keine Töne.');
        this.T = t;
        this.dran = 0;
        return this.zeig().then(ok => {
          if (ok) return this.herleiten();
        });
      }
      async herleiten() {
        var l = this.lage,
          z,
          i,
          $ = this.$;
        if (!l || !l.art || !this.alle) return;
        this.leer();
        z = this.z;
        this.beginne(() => {
          if (!z.fertig) this.leer();
        });
        this.scrollIntoView({ block: 'nearest', behavior: QLEF.ruhig() ? 'auto' : 'smooth' });
        z.ort = 'noten';
        for (i = 0; i <= l.st; i++) {
          z.stufe = i;
          this.male();
          this.instrumente.ton(ton(l.u.s + i, 0).m, STUFE_MS); // nur Stammtöne, auch Start und Ziel ohne Vorzeichen
          await this.warte(STUFE_MS);
        }
        z.name = true;
        z.flug = 'name';
        this.male();
        await this.fliege(this.zeilen[0].cells[l.st + 1], $('.name'));
        z.flug = '';
        this.male();
        await this.warte(PAUSE);
        z.ort = 'tasten';
        for (i = 0; i <= l.h; i++) {
          z.hts = i;
          this.male();
          this.tasten([l.u.m + i]);
          this.instrumente.ton(l.u.m + i, HTS_MS);
          await this.warte(HTS_MS);
        }
        this.tasten([]);
        await this.warte(PAUSE - HTS_MS);
        z.ort = null;
        z.treffer = true;
        this.male();
        await this.warte(PAUSE);
        await this.fliege(this.zeilen[13 - l.h].cells[l.st + 1], $('.art'));
        z.art = z.fertig = true;
        this.male();
        await this.zusammen(l);
      }
      // Ein Wort fliegt aus der Tabelle an seinen Platz im Ergebniskasten
      fliege(zelle, ziel) {
        if (QLEF.ruhig()) return;
        var a = zelle.getBoundingClientRect(),
          b = ziel.getBoundingClientRect(),
          f = document.createElement('span'),
          x = a.left + a.width / 2 - b.left - b.width / 2,
          y = a.top + a.height / 2 - b.top - b.height / 2;
        f.className = 'flug ' + ziel.className;
        f.textContent = ziel.textContent;
        f.setAttribute('aria-hidden', 'true');
        f.style.left = b.left + 'px';
        f.style.top = b.top + 'px';
        this.shadowRoot.appendChild(f);
        return new Promise(ja => {
          f.animate(
            [
              { transform: 'translate(' + x + 'px,' + y + 'px) scale(.6)' },
              { transform: 'translate(' + x + 'px,' + y + 'px) scale(1.25)', offset: 0.25 },
              { transform: 'translate(' + x * 0.45 + 'px,' + (y * 0.45 - 30) + 'px) scale(1.35)', offset: 0.65 },
              { transform: 'none' },
            ],
            { duration: FLUG_MS, easing: 'ease-in-out', fill: 'both' },
          ).onfinish = () => {
            // stoppe() hat das Wort schon entfernt: dann geht auch der Ablauf nicht weiter
            if (!f.isConnected) return;
            f.remove();
            ja();
          };
        });
      }
    },
  );
})();
